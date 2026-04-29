package com.vornics.live_coding_platform.execution;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.vornics.live_coding_platform.dto.ExecutionResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Base64;
import java.util.Map;

@Service
public class Judge0Service {

    private static final Logger log = LoggerFactory.getLogger(Judge0Service.class);

    // Judge0 CE language IDs — https://ce.judge0.com/languages
    private static final Map<String, Integer> LANGUAGE_IDS = Map.of(
        "python",     71,  // Python 3.8
        "javascript", 63,  // Node.js 12
        "java",       62,  // Java (OpenJDK 13)
        "cpp",        54,  // C++ (GCC 9.2)
        "c",          50,  // C (GCC 9.2)
        "go",         60   // Go 1.13
    );

    // Official free Judge0 Community Edition — no API key needed
    @Value("${judge0.api.url:https://ce.judge0.com}")
    private String apiUrl;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public Judge0Service(ObjectMapper objectMapper) {
        this.restTemplate = new RestTemplate();
        this.objectMapper = objectMapper;
    }

    public ExecutionResult execute(String code, String language, String stdin) {
        long start = System.currentTimeMillis();

        Integer langId = LANGUAGE_IDS.get(language.toLowerCase().trim());
        if (langId == null) {
            return errorResult("Unsupported language: " + language, language, start);
        }

        try {
            Base64.Encoder enc = Base64.getEncoder();
            ObjectNode body = objectMapper.createObjectNode();
            body.put("language_id", langId);
            body.put("source_code", enc.encodeToString(code.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
            body.put("stdin",       enc.encodeToString((stdin != null ? stdin : "").getBytes(java.nio.charset.StandardCharsets.UTF_8)));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> entity = new HttpEntity<>(objectMapper.writeValueAsString(body), headers);

            // wait=true + base64_encoded=true avoids UTF-8 conversion errors
            ResponseEntity<String> response = restTemplate.postForEntity(
                apiUrl + "/submissions?wait=true&base64_encoded=true",
                entity, String.class
            );

            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                return errorResult("Execution engine returned error", language, start);
            }

            return parseResponse(objectMapper.readTree(response.getBody()), language, start);

        } catch (Exception e) {
            log.error("Judge0 execution error: {}", e.getMessage());
            return errorResult("Execution engine error: " + e.getMessage(), language, start);
        }
    }

    private ExecutionResult parseResponse(JsonNode root, String language, long start) {
        ExecutionResult result = new ExecutionResult();
        result.setLanguage(language);
        result.setExecutionTimeMs(System.currentTimeMillis() - start);

        String stdout        = b64decode(root.path("stdout").asText(""));
        String stderr        = b64decode(root.path("stderr").asText(""));
        String compileOutput = b64decode(root.path("compile_output").asText(""));
        int statusId         = root.path("status").path("id").asInt(0);

        // Status 3 = Accepted
        boolean success = statusId == 3;
        result.setOutput(stdout);
        result.setSuccess(success);
        result.setExitCode(success ? 0 : 1);

        // Build error from compile output + stderr
        StringBuilder error = new StringBuilder();
        if (!compileOutput.isEmpty()) error.append(compileOutput);
        if (!stderr.isEmpty()) {
            if (error.length() > 0) error.append("\n");
            error.append(stderr);
        }
        if (statusId == 5)  error.insert(0, "Time Limit Exceeded\n");
        if (statusId == 6)  error.insert(0, "Compilation Error\n");
        if (statusId == 11) error.insert(0, "Runtime Error\n");
        if (statusId == 12) error.insert(0, "Runtime Error (SIGSEGV)\n");

        result.setError(error.toString());
        return result;
    }

    private String b64decode(String s) {
        if (s == null || s.isBlank()) return "";
        try {
            return new String(Base64.getDecoder().decode(s), java.nio.charset.StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return s;
        }
    }

    private ExecutionResult errorResult(String message, String language, long start) {
        ExecutionResult r = new ExecutionResult();
        r.setOutput("");
        r.setError(message);
        r.setExecutionTimeMs(System.currentTimeMillis() - start);
        r.setSuccess(false);
        r.setExitCode(-1);
        r.setLanguage(language);
        return r;
    }
}
