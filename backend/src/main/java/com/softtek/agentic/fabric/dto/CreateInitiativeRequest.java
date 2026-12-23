package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreateInitiativeRequest(
        @NotNull UUID projectId,
        @NotBlank String code,
        @NotBlank String title
) {
}
