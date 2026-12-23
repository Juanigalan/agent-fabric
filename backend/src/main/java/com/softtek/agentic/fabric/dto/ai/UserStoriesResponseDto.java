package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record UserStoriesResponseDto(
    String summary,
    List<UserStoryDto> stories
) {}
