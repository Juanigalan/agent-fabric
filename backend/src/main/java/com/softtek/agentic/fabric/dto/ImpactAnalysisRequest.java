package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotBlank;

public record ImpactAnalysisRequest(
        @NotBlank String nodeId,
        String proposedType,
        String proposedName,
        Boolean disconnect
) {
}
