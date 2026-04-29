package com.vornics.live_coding_platform.controller;

import com.vornics.live_coding_platform.dto.ApiResponse;
import com.vornics.live_coding_platform.dto.ExecutionRequest;
import com.vornics.live_coding_platform.dto.ExecutionResult;
import com.vornics.live_coding_platform.exception.ExecutionLimitException;
import com.vornics.live_coding_platform.service.CodeHistoryService;
import com.vornics.live_coding_platform.service.ExecutionService;
import com.vornics.live_coding_platform.service.RateLimiterService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ExecutionController {

    private static final Logger log = LoggerFactory.getLogger(ExecutionController.class);

    private final ExecutionService executionService;
    private final CodeHistoryService codeHistoryService;
    private final RateLimiterService rateLimiterService;

    public ExecutionController(ExecutionService executionService,
                               CodeHistoryService codeHistoryService,
                               RateLimiterService rateLimiterService) {
        this.executionService   = executionService;
        this.codeHistoryService = codeHistoryService;
        this.rateLimiterService = rateLimiterService;
    }

    @PostMapping("/execute")
    public ResponseEntity<ApiResponse<ExecutionResult>> execute(
            @Valid @RequestBody ExecutionRequest request,
            @AuthenticationPrincipal String userId) {

        String callerId = userId != null ? userId : "anonymous";

        if (!rateLimiterService.canMakeApiRequest(callerId)) {
            throw new ExecutionLimitException("API rate limit exceeded — max 100 requests per minute");
        }
        if (!rateLimiterService.canExecuteCode(callerId)) {
            throw new ExecutionLimitException("Execution rate limit exceeded — max 10 executions per minute");
        }

        ExecutionResult result = executionService.execute(request);

        if (result.isSuccess()) {
            try {
                codeHistoryService.saveHistory(
                        request.getRoomId(),
                        callerId,
                        request.getCode(),
                        request.getLanguage()
                );
            } catch (Exception e) {
                log.warn("Could not save code history: {}", e.getMessage());
            }
        }

        return ResponseEntity.ok(ApiResponse.success(result));
    }
}
