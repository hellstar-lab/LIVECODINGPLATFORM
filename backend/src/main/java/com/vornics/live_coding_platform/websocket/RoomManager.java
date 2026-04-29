package com.vornics.live_coding_platform.websocket;

import com.vornics.live_coding_platform.redis.RedisKeyConstants;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketSession;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Component
public class RoomManager {

    private final StringRedisTemplate redisTemplate;

    private final Map<String, Set<WebSocketSession>> roomSessions = new ConcurrentHashMap<>();

    // sessionId → participant info (name, color)
    private final Map<String, ParticipantInfo> sessionParticipants = new ConcurrentHashMap<>();

    public RoomManager(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void addSession(String roomId, WebSocketSession session, String userId, String userName) {
        roomSessions
                .computeIfAbsent(roomId, id -> ConcurrentHashMap.newKeySet())
                .add(session);
        String color = generateColor(userId);
        sessionParticipants.put(session.getId(), new ParticipantInfo(userId, userName, false, color));
    }

    public ParticipantInfo removeSession(String roomId, WebSocketSession session) {
        Set<WebSocketSession> sessions = roomSessions.get(roomId);
        if (sessions != null) {
            sessions.remove(session);
            if (sessions.isEmpty()) {
                roomSessions.remove(roomId);
                redisTemplate.delete(RedisKeyConstants.ROOM_CODE_PREFIX + roomId);
            }
        }
        return sessionParticipants.remove(session.getId());
    }

    public Set<WebSocketSession> getSessions(String roomId) {
        return roomSessions.getOrDefault(roomId, Collections.emptySet());
    }

    public ParticipantInfo getParticipant(String sessionId) {
        return sessionParticipants.get(sessionId);
    }

    public List<ParticipantInfo> getParticipants(String roomId) {
        List<ParticipantInfo> list = new ArrayList<>();
        for (WebSocketSession s : getSessions(roomId)) {
            ParticipantInfo info = sessionParticipants.get(s.getId());
            if (info != null) list.add(info);
        }
        return list;
    }

    public String getCode(String roomId) {
        String code = redisTemplate.opsForValue().get(RedisKeyConstants.ROOM_CODE_PREFIX + roomId);
        return code != null ? code : "";
    }

    public void setCode(String roomId, String code) {
        if (code != null) {
            redisTemplate.opsForValue().set(RedisKeyConstants.ROOM_CODE_PREFIX + roomId, code, 24, TimeUnit.HOURS);
        }
    }

    private String generateColor(String userId) {
        String[] colors = {"#e74c3c","#3498db","#2ecc71","#f39c12","#9b59b6","#1abc9c","#e67e22","#e91e63"};
        return colors[Math.abs(userId.hashCode()) % colors.length];
    }

    public static class ParticipantInfo {
        public final String id;
        public final String name;
        public final boolean isHost;
        public final String color;

        public ParticipantInfo(String id, String name, boolean isHost, String color) {
            this.id = id;
            this.name = name;
            this.isHost = isHost;
            this.color = color;
        }
    }
}

