package com.softtek.agentic.fabric.dto.ai;

import jakarta.validation.constraints.NotBlank;

import java.util.Map;

public record ArchitectureRecommendationRequest(
        @NotBlank String questionKey,
        @NotBlank String selectedOption,
        Map<String, String> context
) {
}
