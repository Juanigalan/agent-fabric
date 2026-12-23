package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record SaveTraceLinkRequest(
        @NotNull UUID revisionId,
        @NotBlank String sourceType,
        @NotBlank String sourceId,
        @NotBlank String targetType,
        @NotBlank String targetId,
        String linkType,
        String status,
        String justification
) {
}
