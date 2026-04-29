package com.vornics.live_coding_platform.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExecutionResult {
    private String output;
    private String error;
    private long executionTimeMs;
    private boolean success;
    private int exitCode;
    private String language;
}
