package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record EpicDto(
        String id,
        String code,
        String title,
        String description,
        List<UserStoryDto> stories
) {
}
