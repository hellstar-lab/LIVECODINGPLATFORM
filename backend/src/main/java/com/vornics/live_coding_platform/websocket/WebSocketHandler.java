package com.vornics.live_coding_platform.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.vornics.live_coding_platform.dto.ExecutionRequest;
import com.vornics.live_coding_platform.dto.ExecutionResult;
import com.vornics.live_coding_platform.model.User;
import com.vornics.live_coding_platform.repository.UserRepository;
import com.vornics.live_coding_platform.security.JwtTokenProvider;
import com.vornics.live_coding_platform.service.ExecutionService;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Component
public class WebSocketHandler extends TextWebSocketHandler {

    private final RoomManager roomManager;
    private final MessageRouter messageRouter;
    private final ExecutionService executionService;
    private final ObjectMapper objectMapper;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    public WebSocketHandler(RoomManager roomManager, MessageRouter messageRouter,
                            ExecutionService executionService, ObjectMapper objectMapper,
                            JwtTokenProvider jwtTokenProvider, UserRepository userRepository) {
        this.roomManager = roomManager;
        this.messageRouter = messageRouter;
        this.executionService = executionService;
        this.objectMapper = objectMapper;
        this.jwtTokenProvider = jwtTokenProvider;
        this.userRepository = userRepository;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String token = extractToken(session);
        if (token == null) {
            session.close(CloseStatus.POLICY_VIOLATION.withReason("Missing token"));
            return;
        }
        try {
            jwtTokenProvider.validateToken(token);
            String userId = jwtTokenProvider.getUserIdFromToken(token);
            Optional<User> userOpt = userRepository.findById(userId);
            String userName = userOpt.map(User::getUsername).orElse("Unknown");
            session.getAttributes().put("userId", userId);
            session.getAttributes().put("userName", userName);
        } catch (Exception e) {
            session.close(CloseStatus.POLICY_VIOLATION.withReason("Invalid token"));
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        try {
            JsonNode rootNode = objectMapper.readTree(message.getPayload());
            String type = rootNode.has("type") ? rootNode.get("type").asText() : "unknown";
            JsonNode payload = rootNode.get("payload");

            String roomId = getRoomId(session);

            switch (type) {
                case "join-room": {
                    String userId = (String) session.getAttributes().getOrDefault("userId", session.getId());
                    String userName = (String) session.getAttributes().getOrDefault("userName", "Anonymous");
                    System.out.println("join-room: session=" + session.getId() + " room=" + roomId + " user=" + userName);

                    roomManager.addSession(roomId, session, userId, userName);
                    RoomManager.ParticipantInfo self = roomManager.getParticipant(session.getId());

                    // Send current room-state (code) to the joiner
                    String currentCode = roomManager.getCode(roomId);
                    ObjectNode roomStateMsg = objectMapper.createObjectNode();
                    roomStateMsg.put("type", "room-state");
                    ObjectNode roomStatePayload = objectMapper.createObjectNode();
                    roomStatePayload.put("code", currentCode);
                    roomStateMsg.set("payload", roomStatePayload);
                    sendSafe(session, new TextMessage(objectMapper.writeValueAsString(roomStateMsg)));

                    // Send existing participants list to the joiner
                    List<RoomManager.ParticipantInfo> allParticipants = roomManager.getParticipants(roomId);
                    ObjectNode participantsMsg = objectMapper.createObjectNode();
                    participantsMsg.put("type", "room-participants");
                    ArrayNode participantsArr = objectMapper.createArrayNode();
                    for (RoomManager.ParticipantInfo p : allParticipants) {
                        ObjectNode pNode = objectMapper.createObjectNode();
                        pNode.put("id", p.id);
                        pNode.put("name", p.name);
                        pNode.put("isHost", p.isHost);
                        pNode.put("color", p.color);
                        participantsArr.add(pNode);
                    }
                    participantsMsg.set("payload", participantsArr);
                    sendSafe(session, new TextMessage(objectMapper.writeValueAsString(participantsMsg)));

                    // Broadcast user-joined to all OTHER sessions in the room
                    if (self != null) {
                        ObjectNode joinedMsg = objectMapper.createObjectNode();
                        joinedMsg.put("type", "user-joined");
                        ObjectNode joinedPayload = objectMapper.createObjectNode();
                        joinedPayload.put("id", self.id);
                        joinedPayload.put("name", self.name);
                        joinedPayload.put("isHost", self.isHost);
                        joinedPayload.put("color", self.color);
                        joinedMsg.set("payload", joinedPayload);
                        broadcast(roomId, new TextMessage(objectMapper.writeValueAsString(joinedMsg)), session.getId());
                    }
                    break;
                }

                case "code-change": {
                    String incomingCode = payload != null && payload.isTextual()
                            ? payload.asText()
                            : (payload != null && payload.has("code") ? payload.get("code").asText() : "");
                    System.out.println("code-change in room " + roomId + " from " + session.getId() + " len=" + incomingCode.length());
                    messageRouter.routeToRoom(roomId, new TextMessage(incomingCode), session.getId());
                    break;
                }

                case "cursor-move":
                    broadcast(roomId, message, session.getId());
                    break;

                case "chat-message":
                    broadcast(roomId, message, session.getId());
                    break;

                case "execute-code": {
                    if (payload == null || !payload.has("code") || !payload.has("language")) {
                        System.err.println("execute-code: missing code or language in payload");
                        break;
                    }
                    ExecutionRequest req = new ExecutionRequest();
                    req.setCode(payload.get("code").asText());
                    req.setLanguage(payload.get("language").asText());
                    req.setStdin(payload.has("stdin") ? payload.get("stdin").asText() : "");
                    req.setRoomId(roomId);

                    ExecutionResult result = executionService.execute(req);

                    ObjectNode execResponse = objectMapper.createObjectNode();
                    execResponse.put("type", "execution-result");
                    execResponse.set("payload", objectMapper.valueToTree(result));
                    broadcast(roomId, new TextMessage(objectMapper.writeValueAsString(execResponse)), null);
                    break;
                }

                default:
                    System.err.println("Warning: unknown websocket event type: " + type);
                    break;
            }
        } catch (Exception e) {
            System.err.println("Failed to process websocket message: " + e.getMessage());
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String roomId = getRoomId(session);
        RoomManager.ParticipantInfo leaving = roomManager.removeSession(roomId, session);
        System.out.println("Session " + session.getId() + " left room: " + roomId);

        if (leaving != null) {
            try {
                ObjectNode leftMsg = objectMapper.createObjectNode();
                leftMsg.put("type", "user-left");
                ObjectNode leftPayload = objectMapper.createObjectNode();
                leftPayload.put("id", leaving.id);
                leftPayload.put("name", leaving.name);
                leftMsg.set("payload", leftPayload);
                broadcast(roomId, new TextMessage(objectMapper.writeValueAsString(leftMsg)), null);
            } catch (Exception e) {
                System.err.println("Failed to broadcast user-left: " + e.getMessage());
            }
        }
    }

    private String getRoomId(WebSocketSession session) {
        java.net.URI uri = session.getUri();
        if (uri == null) return "default";
        String path = uri.getPath();
        String[] parts = path.split("/");
        return parts.length > 0 ? parts[parts.length - 1] : "default";
    }

    private String extractToken(WebSocketSession session) {
        java.net.URI uri = session.getUri();
        if (uri == null) return null;
        String query = uri.getQuery();
        if (query == null) return null;
        for (String param : query.split("&")) {
            if (param.startsWith("token=")) {
                return java.net.URLDecoder.decode(param.substring(6), java.nio.charset.StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    // WebSocket sessions are NOT thread-safe — synchronize on the session object
    // before every sendMessage to prevent TEXT_PARTIAL_WRITING errors.
    private void sendSafe(WebSocketSession session, TextMessage message) {
        synchronized (session) {
            if (!session.isOpen()) return;
            try {
                session.sendMessage(message);
            } catch (IOException e) {
                System.err.println("Failed to send to " + session.getId() + ": " + e.getMessage());
            }
        }
    }

    private void broadcast(String roomId, TextMessage message, String excludeSessionId) {
        for (WebSocketSession s : roomManager.getSessions(roomId)) {
            if (excludeSessionId == null || !s.getId().equals(excludeSessionId)) {
                sendSafe(s, message);
            }
        }
    }
}
