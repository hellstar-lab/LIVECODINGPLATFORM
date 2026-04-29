package com.vornics.live_coding_platform.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;

@Component
public class MessageRouter {

    private final RoomManager roomManager;
    private final OTHandler otHandler;
    private final ObjectMapper objectMapper;

    public MessageRouter(RoomManager roomManager, OTHandler otHandler) {
        this.roomManager = roomManager;
        this.otHandler = otHandler;
        this.objectMapper = new ObjectMapper();
    }

    public void routeToRoom(String roomId, TextMessage message, String excludeSessionId) {
        String currentCode = roomManager.getCode(roomId);
        String resolvedCode = otHandler.applyChange(currentCode, message.getPayload());

        roomManager.setCode(roomId, resolvedCode);

        try {
            ObjectNode execResponse = objectMapper.createObjectNode();
            execResponse.put("type", "code-change");
            execResponse.put("payload", resolvedCode);
            TextMessage resolvedMessage = new TextMessage(objectMapper.writeValueAsString(execResponse));

            for (WebSocketSession session : roomManager.getSessions(roomId)) {
                if (session.isOpen() && !session.getId().equals(excludeSessionId)) {
                    synchronized (session) {
                        try {
                            session.sendMessage(resolvedMessage);
                        } catch (IOException e) {
                            System.err.println("Failed to send message to session "
                                    + session.getId() + ": " + e.getMessage());
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("Failed to broadcast code change: " + e.getMessage());
        }
    }
}
