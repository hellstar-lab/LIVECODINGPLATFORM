package com.vornics.live_coding_platform.exception;

public class ExecutionLimitException extends RuntimeException {
    public ExecutionLimitException(String message) {
        super(message);
    }
}
