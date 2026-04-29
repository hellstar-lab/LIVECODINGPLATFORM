package com.vornics.live_coding_platform.repository;

import com.vornics.live_coding_platform.model.RoomMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RoomMemberRepository extends JpaRepository<RoomMember, String> {

    /**
     * Returns all members belonging to a specific room.
     *
     * @param roomId the UUID of the room
     * @return list of RoomMember entities for that room
     */
    List<RoomMember> findByRoomId(String roomId);
}
