package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record UserStoryDto(
        String id,
        String code,
        String title,
        String description,
        List<String> acceptanceCriteria,
        String priority,
        String estimatedEffort
) {
}
