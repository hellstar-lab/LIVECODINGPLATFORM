package com.vornics.live_coding_platform.service;

import com.vornics.live_coding_platform.exception.RoomNotFoundException;
import com.vornics.live_coding_platform.model.Room;
import com.vornics.live_coding_platform.repository.RoomRepository;
import com.vornics.live_coding_platform.websocket.RoomManager;
import com.vornics.live_coding_platform.exception.RoomFullException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RoomService {

    private final RoomRepository roomRepository;
    private final RoomManager roomManager;

    public RoomService(RoomRepository roomRepository, RoomManager roomManager) {
        this.roomRepository = roomRepository;
        this.roomManager    = roomManager;
    }

    public Room createRoom(String name, String createdByUserId) {
        Room room = new Room();
        room.setName(name);
        room.setCreatedByUserId(createdByUserId);
        return roomRepository.save(room);
    }

    public List<Room> getAllRooms() {
        return roomRepository.findAll();
    }

    public Room getRoomById(String roomId) {
        return roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException("Room not found: " + roomId));
    }

    public void deleteRoom(String roomId, String userId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException("Room not found: " + roomId));

        if (!userId.equals(room.getCreatedByUserId())) {
            throw new AccessDeniedException("Only the room creator can delete this room");
        }

        roomRepository.delete(room);
    }

    public void validateJoinRoom(String roomId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new RoomNotFoundException("Room not found: " + roomId));

        int currentCount = roomManager.getSessions(roomId).size();
        if (currentCount >= room.getMaxParticipants()) {
            throw new RoomFullException(
                    "Room has reached its maximum capacity of " + room.getMaxParticipants() + " participants");
        }
    }
}
