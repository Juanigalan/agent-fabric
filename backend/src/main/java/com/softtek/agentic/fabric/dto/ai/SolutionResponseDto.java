package com.softtek.agentic.fabric.dto.ai;

import java.util.Map;

public record SolutionResponseDto(
    Map<String, String> suggestedFields,
    String summary
) {}
