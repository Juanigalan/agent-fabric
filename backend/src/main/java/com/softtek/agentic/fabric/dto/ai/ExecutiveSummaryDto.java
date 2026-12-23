package com.softtek.agentic.fabric.dto.ai;

public record ExecutiveSummaryDto(
        String summary,
        String problem,
        String scope,
        String keyAssumptions,
        String risks,
        String nextSteps
) {
}
