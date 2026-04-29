package com.vornics.live_coding_platform.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Stores a snapshot of code that was executed inside a room.
 * One record is created per successful execution.
 */
@Entity
@Table(name = "code_history")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CodeHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private String id;

    /** The room this snapshot belongs to. */
    @Column(nullable = false)
    private String roomId;

    /** The user who triggered the execution. */
    @Column(nullable = false)
    private String userId;

    /** The full source code that was executed. Stored as TEXT to allow large payloads. */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String code;

    /** The programming language of the executed code (e.g. "python", "java"). */
    @Column(nullable = false)
    private String language;

    /** Timestamp of when this snapshot was saved. Set automatically on first persist. */
    @Column(nullable = false, updatable = false)
    private LocalDateTime savedAt;

    @PrePersist
    protected void onSave() {
        this.savedAt = LocalDateTime.now();
    }
}
