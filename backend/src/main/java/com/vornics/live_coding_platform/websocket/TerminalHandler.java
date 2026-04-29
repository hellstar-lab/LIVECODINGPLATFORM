package com.vornics.live_coding_platform.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.vornics.live_coding_platform.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.*;

@Component
public class TerminalHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(TerminalHandler.class);

    private final ObjectMapper     objectMapper;
    private final JwtTokenProvider jwtTokenProvider;
    private final ExecutorService  executor = Executors.newCachedThreadPool();

    private final ConcurrentHashMap<String, Process>      processes  = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, OutputStream> stdinPipes = new ConcurrentHashMap<>();

    public TerminalHandler(ObjectMapper objectMapper, JwtTokenProvider jwtTokenProvider) {
        this.objectMapper     = objectMapper;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        String token = extractToken(session);
        if (token == null) {
            closeQuietly(session, CloseStatus.POLICY_VIOLATION.withReason("Missing token"));
            return;
        }
        try {
            jwtTokenProvider.validateToken(token);
        } catch (Exception e) {
            closeQuietly(session, CloseStatus.POLICY_VIOLATION.withReason("Invalid token"));
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        try {
            JsonNode root = objectMapper.readTree(message.getPayload());
            String type   = root.path("type").asText("");

            if ("start".equals(type)) {
                String code     = root.path("code").asText("");
                String language = root.path("language").asText("python").toLowerCase().trim();
                killExisting(session.getId());
                executor.submit(() -> runProcess(session, code, language));

            } else if ("input".equals(type)) {
                String data = root.path("data").asText("");
                if (data.isEmpty()) return;
                OutputStream pipe = stdinPipes.get(session.getId());
                if (pipe != null) {
                    // Echo to terminal
                    for (char ch : data.toCharArray()) {
                        if (ch == '\r') {
                            sendOutput(session, "\r\n");
                        } else if (ch == '\b' || ch == 127) {
                            sendOutput(session, "\b \b");
                        } else {
                            sendOutput(session, String.valueOf(ch));
                        }
                    }
                    // Send to process stdin (\r → \n for Unix)
                    try {
                        pipe.write(data.replace("\r", "\n")
                                       .getBytes(java.nio.charset.StandardCharsets.UTF_8));
                        pipe.flush();
                    } catch (IOException ignored) {}
                }
            }
        } catch (Exception e) {
            sendOutput(session, "\033[31mError: " + e.getMessage() + "\033[0m\r\n");
            sendDone(session, -1);
        }
    }

    private void runProcess(WebSocketSession session, String code, String language) {
        Path workDir = null;
        try {
            workDir = Files.createTempDirectory("livecode-");

            List<String> cmd = buildCommand(language, code, workDir);
            if (cmd == null) {
                sendOutput(session, "\033[31mUnsupported language: " + language + "\033[0m\r\n");
                sendDone(session, 1);
                return;
            }

            ProcessBuilder pb = new ProcessBuilder(cmd)
                .directory(workDir.toFile())
                .redirectErrorStream(true);
            pb.environment().put("PYTHONUNBUFFERED", "1");

            Process proc = pb.start();
            processes.put(session.getId(), proc);
            stdinPipes.put(session.getId(), proc.getOutputStream());

            // Stream stdout+stderr to WebSocket in real time
            executor.submit(() -> {
                try (InputStream is = proc.getInputStream()) {
                    byte[] buf = new byte[256];
                    int n;
                    while ((n = is.read(buf)) != -1) {
                        String chunk = new String(buf, 0, n, java.nio.charset.StandardCharsets.UTF_8);
                        sendOutput(session, chunk.replace("\r\n", "\n").replace("\n", "\r\n"));
                    }
                } catch (IOException ignored) {}
            });

            int exitCode = proc.waitFor();
            processes.remove(session.getId());
            stdinPipes.remove(session.getId());
            sendDone(session, exitCode);

        } catch (Exception e) {
            log.error("Process execution error", e);
            sendOutput(session, "\033[31mExecution error: " + e.getMessage() + "\033[0m\r\n");
            sendDone(session, -1);
        } finally {
            if (workDir != null) {
                try { deleteDir(workDir); } catch (IOException ignored) {}
            }
        }
    }

    private List<String> buildCommand(String language, String code, Path workDir) throws Exception {
        return switch (language) {
            case "python"     -> {
                Path f = workDir.resolve("main.py");
                Files.writeString(f, code);
                yield List.of("python3", "-u", f.toString());
            }
            case "javascript" -> {
                Path f = workDir.resolve("main.js");
                Files.writeString(f, code);
                yield List.of("node", f.toString());
            }
            case "cpp" -> {
                Path src = workDir.resolve("main.cpp");
                Path bin = workDir.resolve("main");
                Files.writeString(src, code);
                compile(List.of("g++", "-o", bin.toString(), src.toString()), workDir);
                yield List.of(bin.toString());
            }
            case "c" -> {
                Path src = workDir.resolve("main.c");
                Path bin = workDir.resolve("main");
                Files.writeString(src, code);
                compile(List.of("gcc", "-o", bin.toString(), src.toString()), workDir);
                yield List.of(bin.toString());
            }
            case "java" -> {
                String className = extractClassName(code);
                Path src = workDir.resolve(className + ".java");
                Files.writeString(src, code);
                compile(List.of("javac", src.toString()), workDir);
                yield List.of("java", "-cp", workDir.toString(), className);
            }
            case "go" -> {
                Path f = workDir.resolve("main.go");
                Files.writeString(f, code);
                yield List.of("go", "run", f.toString());
            }
            default -> null;
        };
    }

    // Compile synchronously; throws with compiler output on failure
    private void compile(List<String> cmd, Path workDir) throws Exception {
        Process p = new ProcessBuilder(cmd)
            .directory(workDir.toFile())
            .redirectErrorStream(true)
            .start();
        String out      = new String(p.getInputStream().readAllBytes());
        int    exitCode = p.waitFor();
        if (exitCode != 0) throw new RuntimeException("Compilation failed:\n" + out);
    }

    private String extractClassName(String code) {
        Matcher m = Pattern.compile("public\\s+class\\s+(\\w+)").matcher(code);
        return m.find() ? m.group(1) : "Main";
    }

    private void killExisting(String sessionId) {
        Process p = processes.remove(sessionId);
        if (p != null) p.destroyForcibly();
        stdinPipes.remove(sessionId);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        killExisting(session.getId());
    }

    private String extractToken(WebSocketSession session) {
        String query = session.getUri() != null ? session.getUri().getQuery() : null;
        if (query != null) {
            for (String param : query.split("&")) {
                if (param.startsWith("token=")) {
                    return java.net.URLDecoder.decode(
                        param.substring(6), java.nio.charset.StandardCharsets.UTF_8);
                }
            }
        }
        return null;
    }

    private void sendOutput(WebSocketSession session, String text) {
        try {
            ObjectNode msg = objectMapper.createObjectNode();
            msg.put("type", "output");
            msg.put("data", text);
            synchronized (session) {
                if (session.isOpen())
                    session.sendMessage(new TextMessage(objectMapper.writeValueAsString(msg)));
            }
        } catch (Exception e) { log.warn("Failed to send output: {}", e.getMessage()); }
    }

    private void sendDone(WebSocketSession session, int exitCode) {
        try {
            ObjectNode msg = objectMapper.createObjectNode();
            msg.put("type", "done");
            msg.put("exitCode", exitCode);
            synchronized (session) {
                if (session.isOpen())
                    session.sendMessage(new TextMessage(objectMapper.writeValueAsString(msg)));
            }
        } catch (Exception e) { log.warn("Failed to send done: {}", e.getMessage()); }
    }

    private void closeQuietly(WebSocketSession session, CloseStatus status) {
        try { session.close(status); } catch (Exception ignored) {}
    }

    private void deleteDir(Path dir) throws IOException {
        try (var walk = Files.walk(dir)) {
            walk.sorted(Comparator.reverseOrder()).map(Path::toFile).forEach(File::delete);
        }
    }
}
