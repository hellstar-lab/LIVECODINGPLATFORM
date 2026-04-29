package com.vornics.live_coding_platform.repository;

import com.vornics.live_coding_platform.model.CodeHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodeHistoryRepository extends JpaRepository<CodeHistory, String> {

    /**
     * Returns all code history entries for a given room, sorted by savedAt descending
     * (newest first). Spring Data JPA derives the query from the method name.
     *
     * @param roomId the UUID of the room
     * @return list of CodeHistory entries ordered newest → oldest
     */
    List<CodeHistory> findByRoomIdOrderBySavedAtDesc(String roomId);
}
