package com.softtek.agentic.fabric.validation;

import com.softtek.agentic.fabric.skill.SkillResult;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record ValidationReport(
        Instant generatedAt,
        boolean readyToBuild,
        List<String> missingCritical,
        List<String> missingRecommended,
        Map<String, SkillResult> skillResults,
        List<String> recommendations
) {
}
