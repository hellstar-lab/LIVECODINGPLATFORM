package com.vornics.live_coding_platform.dto;

import com.vornics.live_coding_platform.model.CodeHistory;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class HistoryResponse {

    private final String id;
    private final String roomId;
    private final String userId;
    private final String language;
    private final LocalDateTime savedAt;

    public HistoryResponse(CodeHistory h) {
        this.id       = h.getId();
        this.roomId   = h.getRoomId();
        this.userId   = h.getUserId();
        this.language = h.getLanguage();
        this.savedAt  = h.getSavedAt();
    }
}
