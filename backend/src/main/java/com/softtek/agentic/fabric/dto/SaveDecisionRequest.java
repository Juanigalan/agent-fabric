package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record SaveDecisionRequest(
        @NotNull UUID revisionId,
        @NotBlank String decisionCode,
        @NotBlank String title,
        String detail,
        String status,
        Boolean blocking,
        @NotBlank String source,
        String sourceId,
        String owner
) {
}
