package com.vornics.live_coding_platform.exception;

import com.vornics.live_coding_platform.dto.ApiResponse;
import io.jsonwebtoken.ExpiredJwtException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private <T> ResponseEntity<ApiResponse<T>> err(String code, String message, HttpStatus status) {
        return ResponseEntity.status(status).body(ApiResponse.error(message, code));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(e -> e.getField() + ": " + e.getDefaultMessage())
                .orElse("Validation failed");
        return err("VALIDATION_001", msg, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleUnreadable(HttpMessageNotReadableException ex) {
        return err("VALIDATION_002", "Invalid request body", HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException ex) {
        return err("EXEC_001", ex.getMessage(), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(UsernameNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleUsernameNotFound(UsernameNotFoundException ex) {
        return err("AUTH_002", ex.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDenied(AccessDeniedException ex) {
        return err("AUTH_003", "Not authorized", HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(InvalidTokenException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidToken(InvalidTokenException ex) {
        return err("AUTH_001", ex.getMessage(), HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(ExpiredJwtException.class)
    public ResponseEntity<ApiResponse<Void>> handleExpiredJwt(ExpiredJwtException ex) {
        return err("AUTH_001", "Token expired", HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler(RoomNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleRoomNotFound(RoomNotFoundException ex) {
        return err("ROOM_001", ex.getMessage(), HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(RoomFullException.class)
    public ResponseEntity<ApiResponse<Void>> handleRoomFull(RoomFullException ex) {
        return err("ROOM_002", ex.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(CodeSyntaxException.class)
    public ResponseEntity<ApiResponse<Void>> handleCodeSyntax(CodeSyntaxException ex) {
        return err("EXEC_001", ex.getMessage(), HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(ExecutionLimitException.class)
    public ResponseEntity<ApiResponse<Void>> handleExecutionLimit(ExecutionLimitException ex) {
        return err("EXEC_002", ex.getMessage(), HttpStatus.TOO_MANY_REQUESTS);
    }

    @ExceptionHandler(ExecutionTimeoutException.class)
    public ResponseEntity<ApiResponse<Void>> handleExecutionTimeout(ExecutionTimeoutException ex) {
        return err("EXEC_003", ex.getMessage(), HttpStatus.REQUEST_TIMEOUT);
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiResponse<Void>> handleRuntime(RuntimeException ex) {
        String msg = ex.getMessage();
        if (msg != null && (msg.toLowerCase().contains("expired")
                || msg.toLowerCase().contains("token")
                || msg.toLowerCase().contains("jwt"))) {
            return err("AUTH_001", msg, HttpStatus.UNAUTHORIZED);
        }
        if (msg != null && msg.toLowerCase().contains("not found")) {
            return err("NOT_FOUND", msg, HttpStatus.NOT_FOUND);
        }
        log.warn("Unhandled RuntimeException: {}", msg);
        return err("BAD_REQUEST", msg, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneric(Exception ex) {
        log.error("Unhandled exception: {} — {}", ex.getClass().getName(), ex.getMessage(), ex);
        return err("INTERNAL_001", "Internal server error", HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
