package com.vornics.live_coding_platform.service;

import com.vornics.live_coding_platform.dto.ExecutionRequest;
import com.vornics.live_coding_platform.dto.ExecutionResult;
import com.vornics.live_coding_platform.execution.Judge0Service;
import org.springframework.stereotype.Service;

@Service
public class ExecutionService {

    private final Judge0Service judge0Service;

    public ExecutionService(Judge0Service judge0Service) {
        this.judge0Service = judge0Service;
    }

    public ExecutionResult execute(ExecutionRequest request) {
        return judge0Service.execute(request.getCode(), request.getLanguage(), request.getStdin());
    }
}
