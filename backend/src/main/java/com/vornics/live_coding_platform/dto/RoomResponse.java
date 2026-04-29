package com.vornics.live_coding_platform.dto;

import com.vornics.live_coding_platform.model.Room;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class RoomResponse {

    private final String id;
    private final String name;
    private final String createdByUserId;
    private final int maxParticipants;
    private final LocalDateTime createdAt;

    public RoomResponse(Room room) {
        this.id              = room.getId();
        this.name            = room.getName();
        this.createdByUserId = room.getCreatedByUserId();
        this.maxParticipants = room.getMaxParticipants();
        this.createdAt       = room.getCreatedAt();
    }
}
