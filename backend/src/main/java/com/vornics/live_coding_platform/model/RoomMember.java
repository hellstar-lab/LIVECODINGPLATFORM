package com.vornics.live_coding_platform.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Represents a user's membership in a coding room, including their assigned role.
 * Roles: "host" | "editor" | "viewer"
 */
@Entity
@Table(name = "room_members")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RoomMember {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    /** The room this membership belongs to. */
    @Column(nullable = false)
    private String roomId;

    /** The user who is a member of the room. */
    @Column(nullable = false)
    private String userId;

    /**
     * The user's role in the room.
     * Accepted values: "host", "editor", "viewer"
     */
    @Column(nullable = false)
    private String role;

    /** Timestamp of when the user joined the room. Set automatically on persist. */
    @Column(nullable = false, updatable = false)
    private LocalDateTime joinedAt;

    @PrePersist
    protected void onJoin() {
        this.joinedAt = LocalDateTime.now();
    }
}
