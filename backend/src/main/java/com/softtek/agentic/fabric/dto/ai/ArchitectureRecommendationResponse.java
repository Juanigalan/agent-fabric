package com.softtek.agentic.fabric.dto.ai;

public record ArchitectureRecommendationResponse(
        String recommendedOption,
        String reason,
        String advantages,
        String restrictions,
        String missingInfo,
        String confidence
) {
}
