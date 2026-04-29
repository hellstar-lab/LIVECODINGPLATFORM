package com.vornics.live_coding_platform;

import com.vornics.live_coding_platform.exception.RoomNotFoundException;
import com.vornics.live_coding_platform.model.Room;
import com.vornics.live_coding_platform.repository.RoomRepository;
import com.vornics.live_coding_platform.service.RoomService;
import com.vornics.live_coding_platform.websocket.RoomManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RoomServiceTest {

    @Mock
    private RoomRepository roomRepository;

    @Mock
    private RoomManager roomManager;

    @InjectMocks
    private RoomService roomService;

    // ── createRoom() ──────────────────────────────────────────────────────────

    @Test
    void createRoom_success_setsOwnerAndSaves() {
        Room saved = new Room();
        saved.setId("room-uuid-1");
        saved.setName("Test Room");
        saved.setCreatedByUserId("user-1");

        when(roomRepository.save(any(Room.class))).thenReturn(saved);

        Room result = roomService.createRoom("Test Room", "user-1");

        assertThat(result.getId()).isEqualTo("room-uuid-1");
        assertThat(result.getName()).isEqualTo("Test Room");
        assertThat(result.getCreatedByUserId()).isEqualTo("user-1");
        verify(roomRepository).save(any(Room.class));
    }

    // ── getAllRooms() ──────────────────────────────────────────────────────────

    @Test
    void getAllRooms_returnsList() {
        Room r1 = new Room(); r1.setId("room-1"); r1.setName("Room One");
        Room r2 = new Room(); r2.setId("room-2"); r2.setName("Room Two");
        when(roomRepository.findAll()).thenReturn(List.of(r1, r2));

        List<Room> rooms = roomService.getAllRooms();

        assertThat(rooms).hasSize(2)
                .extracting(Room::getName)
                .containsExactlyInAnyOrder("Room One", "Room Two");
    }

    // ── getRoomById() ─────────────────────────────────────────────────────────

    @Test
    void getRoomById_found_returnsRoom() {
        Room room = new Room(); room.setId("room-uuid-1"); room.setName("Existing Room");
        when(roomRepository.findById("room-uuid-1")).thenReturn(Optional.of(room));

        Room result = roomService.getRoomById("room-uuid-1");

        assertThat(result.getId()).isEqualTo("room-uuid-1");
    }

    @Test
    void getRoomById_notFound_throwsRoomNotFoundException() {
        when(roomRepository.findById("ghost")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> roomService.getRoomById("ghost"))
                .isInstanceOf(RoomNotFoundException.class)
                .hasMessageContaining("Room not found");
    }

    // ── deleteRoom() ──────────────────────────────────────────────────────────

    @Test
    void deleteRoom_byOwner_deletesRoom() {
        Room room = new Room(); room.setId("room-1"); room.setCreatedByUserId("owner-id");
        when(roomRepository.findById("room-1")).thenReturn(Optional.of(room));

        roomService.deleteRoom("room-1", "owner-id");

        verify(roomRepository).delete(room);
    }

    @Test
    void deleteRoom_byNonOwner_throwsAccessDeniedException() {
        Room room = new Room(); room.setId("room-1"); room.setCreatedByUserId("owner-id");
        when(roomRepository.findById("room-1")).thenReturn(Optional.of(room));

        assertThatThrownBy(() -> roomService.deleteRoom("room-1", "other-user"))
                .isInstanceOf(AccessDeniedException.class);

        verify(roomRepository, never()).delete(any());
    }

    @Test
    void deleteRoom_roomNotFound_throwsRoomNotFoundException() {
        when(roomRepository.findById("ghost")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> roomService.deleteRoom("ghost", "owner-id"))
                .isInstanceOf(RoomNotFoundException.class);
    }
}
