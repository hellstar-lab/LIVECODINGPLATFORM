package com.vornics.live_coding_platform.controller;

import com.vornics.live_coding_platform.dto.ApiResponse;
import com.vornics.live_coding_platform.dto.HistoryResponse;
import com.vornics.live_coding_platform.service.CodeHistoryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final CodeHistoryService codeHistoryService;

    public HistoryController(CodeHistoryService codeHistoryService) {
        this.codeHistoryService = codeHistoryService;
    }

    /** GET /api/history/{roomId} — newest-first, code field excluded from list response */
    @GetMapping("/{roomId}")
    public ResponseEntity<ApiResponse<List<HistoryResponse>>> getHistory(@PathVariable String roomId) {
        List<HistoryResponse> history = codeHistoryService.getHistory(roomId).stream()
                .map(HistoryResponse::new)
                .toList();
        return ResponseEntity.ok(ApiResponse.success(history));
    }
}
