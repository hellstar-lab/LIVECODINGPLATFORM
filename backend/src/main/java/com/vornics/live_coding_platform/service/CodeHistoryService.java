package com.vornics.live_coding_platform.service;

import com.vornics.live_coding_platform.model.CodeHistory;
import com.vornics.live_coding_platform.repository.CodeHistoryRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CodeHistoryService {

    private final CodeHistoryRepository codeHistoryRepository;

    public CodeHistoryService(CodeHistoryRepository codeHistoryRepository) {
        this.codeHistoryRepository = codeHistoryRepository;
    }

    /**
     * Saves a code execution snapshot to history.
     *
     * @param roomId   the room in which the code was run
     * @param userId   the user who triggered the execution
     * @param code     the source code that was executed
     * @param language the programming language (e.g. "python", "java")
     * @return the persisted CodeHistory entity
     */
    public CodeHistory saveHistory(String roomId, String userId, String code, String language) {
        CodeHistory history = new CodeHistory();
        history.setRoomId(roomId);
        history.setUserId(userId);
        history.setCode(code);
        history.setLanguage(language);
        return codeHistoryRepository.save(history);
    }

    /**
     * Retrieves all code history entries for a given room, newest first.
     *
     * @param roomId the UUID of the room
     * @return list of CodeHistory entries ordered newest → oldest
     */
    public List<CodeHistory> getHistory(String roomId) {
        return codeHistoryRepository.findByRoomIdOrderBySavedAtDesc(roomId);
    }
}
