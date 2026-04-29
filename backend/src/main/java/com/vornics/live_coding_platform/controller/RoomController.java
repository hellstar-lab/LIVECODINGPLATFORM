package com.vornics.live_coding_platform.controller;

import com.vornics.live_coding_platform.dto.ApiResponse;
import com.vornics.live_coding_platform.dto.CreateRoomRequest;
import com.vornics.live_coding_platform.dto.RoomResponse;
import com.vornics.live_coding_platform.exception.ExecutionLimitException;
import com.vornics.live_coding_platform.service.RateLimiterService;
import com.vornics.live_coding_platform.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    private final RoomService roomService;
    private final RateLimiterService rateLimiterService;

    public RoomController(RoomService roomService, RateLimiterService rateLimiterService) {
        this.roomService        = roomService;
        this.rateLimiterService = rateLimiterService;
    }

    /** POST /api/rooms  — create a room */
    @PostMapping
    public ResponseEntity<ApiResponse<RoomResponse>> createRoom(
            @Valid @RequestBody CreateRoomRequest body,
            @AuthenticationPrincipal String userId) {

        checkApiRate(userId);
        if (!rateLimiterService.canCreateRoom(userId)) {
            throw new ExecutionLimitException("Rate limit exceeded — max 5 rooms per hour");
        }
        RoomResponse room = new RoomResponse(roomService.createRoom(body.getName(), userId));
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(room));
    }

    /** GET /api/rooms  — list all rooms */
    @GetMapping
    public ResponseEntity<ApiResponse<List<RoomResponse>>> getAllRooms(
            @AuthenticationPrincipal String userId) {

        checkApiRate(userId);
        List<RoomResponse> rooms = roomService.getAllRooms().stream()
                .map(RoomResponse::new)
                .toList();
        return ResponseEntity.ok(ApiResponse.success(rooms));
    }

    /** GET /api/rooms/{roomId}  — get single room */
    @GetMapping("/{roomId}")
    public ResponseEntity<ApiResponse<RoomResponse>> getRoomById(
            @PathVariable String roomId,
            @AuthenticationPrincipal String userId) {

        checkApiRate(userId);
        return ResponseEntity.ok(ApiResponse.success(new RoomResponse(roomService.getRoomById(roomId))));
    }

    /** DELETE /api/rooms/{roomId}  — delete room (host only) */
    @DeleteMapping("/{roomId}")
    public ResponseEntity<ApiResponse<Void>> deleteRoom(
            @PathVariable String roomId,
            @AuthenticationPrincipal String userId) {

        checkApiRate(userId);
        roomService.deleteRoom(roomId, userId);
        return ResponseEntity.ok(ApiResponse.success(null, "Room deleted"));
    }

    /** POST /api/rooms/join — check room exists, return its details */
    @PostMapping("/join")
    public ResponseEntity<ApiResponse<RoomResponse>> joinRoom(
            @RequestBody java.util.Map<String, String> body,
            @AuthenticationPrincipal String userId) {

        checkApiRate(userId);
        String roomId = body.get("roomId");
        if (roomId == null || roomId.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("roomId is required", "INVALID_REQUEST"));
        }
        // Just verify the room exists — capacity is enforced at WebSocket join time
        RoomResponse room = new RoomResponse(roomService.getRoomById(roomId.trim()));
        return ResponseEntity.ok(ApiResponse.success(room, "Room found"));
    }

    // ── Legacy URL aliases (keep for backward compat during migration) ──

    @PostMapping("/create")
    public ResponseEntity<ApiResponse<RoomResponse>> createRoomLegacy(
            @Valid @RequestBody CreateRoomRequest body,
            @AuthenticationPrincipal String userId) {
        return createRoom(body, userId);
    }

    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<RoomResponse>>> getAllRoomsLegacy(
            @AuthenticationPrincipal String userId) {
        return getAllRooms(userId);
    }

    private void checkApiRate(String userId) {
        if (!rateLimiterService.canMakeApiRequest(userId)) {
            throw new ExecutionLimitException("API rate limit exceeded — max 100 requests per minute");
        }
    }
}
