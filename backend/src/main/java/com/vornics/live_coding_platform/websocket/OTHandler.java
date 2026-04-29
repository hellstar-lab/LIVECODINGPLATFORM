package com.vornics.live_coding_platform.websocket;

import org.springframework.stereotype.Component;

/**
 * Basic Operational Transformation (OT) / Conflict Resolution Handler.
 * Currently uses a simple Last-Write-Wins (LWW) strategy, making it 
 * easy to extend later with more complex real-time OT algorithms 
 * (like character-based insert/delete deltas).
 */
@Component
public class OTHandler {

    /**
     * Reconciles incoming changes against the current state of the room's code.
     *
     * @param currentCode The current state of the code on the server.
     * @param newCode     The incoming code from an editing client.
     * @return The consolidated final code state.
     */
    public String applyChange(String currentCode, String newCode) {
        // Advanced real-time collaboration engines would merge diffs here.
        // For a simple demo, we implement a Last-Write-Wins strategy.
        
        if (newCode == null) {
            return currentCode;
        }
        
        return newCode;
    }
}
