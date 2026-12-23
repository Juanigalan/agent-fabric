package com.softtek.agentic.fabric.dto.ai;

import java.util.Map;

public record ArchitectureResponseDto(
    Map<String, String> suggestedFields,
    String risks
) {}
