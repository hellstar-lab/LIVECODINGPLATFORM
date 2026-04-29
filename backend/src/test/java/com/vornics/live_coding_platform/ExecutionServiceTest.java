package com.vornics.live_coding_platform;

import com.vornics.live_coding_platform.dto.ExecutionRequest;
import com.vornics.live_coding_platform.dto.ExecutionResult;
import com.vornics.live_coding_platform.execution.Judge0Service;
import com.vornics.live_coding_platform.service.ExecutionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExecutionServiceTest {

    @Mock
    private Judge0Service judge0Service;

    private ExecutionService executionService;

    @BeforeEach
    void setUp() {
        executionService = new ExecutionService(judge0Service);
    }

    @Test
    void execute_successfulRun_returnsSuccessResult() {
        ExecutionResult mockResult = new ExecutionResult(
                "Hello World\n", "", 120L, true, 0, "python"
        );
        when(judge0Service.execute(anyString(), anyString(), anyString())).thenReturn(mockResult);

        ExecutionRequest req = new ExecutionRequest();
        req.setCode("print('Hello World')");
        req.setLanguage("python");

        ExecutionResult result = executionService.execute(req);

        assertThat(result.isSuccess()).isTrue();
        assertThat(result.getOutput()).contains("Hello World");
        assertThat(result.getExitCode()).isEqualTo(0);
        assertThat(result.getLanguage()).isEqualTo("python");
    }

    @Test
    void execute_runtimeError_returnsFailureResult() {
        ExecutionResult mockResult = new ExecutionResult(
                "", "NameError: name 'x' is not defined", 80L, false, 1, "python"
        );
        when(judge0Service.execute(anyString(), anyString(), anyString())).thenReturn(mockResult);

        ExecutionRequest req = new ExecutionRequest();
        req.setCode("print(x)");
        req.setLanguage("python");

        ExecutionResult result = executionService.execute(req);

        assertThat(result.isSuccess()).isFalse();
        assertThat(result.getError()).contains("NameError");
        assertThat(result.getExitCode()).isEqualTo(1);
    }

    @Test
    void execute_timeout_returnsTimeoutError() {
        ExecutionResult mockResult = new ExecutionResult(
                "", "Execution timed out after 5 seconds.", 5000L, false, -1, "python"
        );
        when(judge0Service.execute(anyString(), anyString(), anyString())).thenReturn(mockResult);

        ExecutionRequest req = new ExecutionRequest();
        req.setCode("while True: pass");
        req.setLanguage("python");

        ExecutionResult result = executionService.execute(req);

        assertThat(result.isSuccess()).isFalse();
        assertThat(result.getError()).containsIgnoringCase("timed out");
    }

    @Test
    void execute_passesCodeAndLanguageToExecutor() {
        ExecutionResult mockResult = new ExecutionResult("2\n", "", 50L, true, 0, "javascript");
        when(judge0Service.execute(anyString(), anyString(), anyString())).thenReturn(mockResult);

        ExecutionRequest req = new ExecutionRequest();
        req.setCode("console.log(1+1)");
        req.setLanguage("javascript");

        ExecutionResult result = executionService.execute(req);

        assertThat(result.getOutput()).isEqualTo("2\n");
        assertThat(result.getLanguage()).isEqualTo("javascript");
    }
}
