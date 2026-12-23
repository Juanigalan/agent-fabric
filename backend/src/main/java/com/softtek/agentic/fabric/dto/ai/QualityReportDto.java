package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record QualityReportDto(
        String summary,
        List<QualityIssueDto> issues
) {
}
