package com.vornics.live_coding_platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class ExecutionRequest {

    @NotBlank(message = "Code cannot be empty")
    private String code;

    @NotBlank(message = "Language is required")
    @Pattern(regexp = "^(python|javascript|java|cpp|c|go)$", message = "Language must be one of: python, javascript, java, cpp, c, go")
    private String language;

    private String roomId;

    private String stdin;
}
