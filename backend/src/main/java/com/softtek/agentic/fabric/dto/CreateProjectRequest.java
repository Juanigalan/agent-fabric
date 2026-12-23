package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateProjectRequest(
        @NotBlank String name,
        String description,
        String templateKey
) {
}
