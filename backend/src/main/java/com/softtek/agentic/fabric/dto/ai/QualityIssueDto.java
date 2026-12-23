package com.softtek.agentic.fabric.dto.ai;

public record QualityIssueDto(
        String severity,
        String field,
        String message,
        String suggestion
) {
}
