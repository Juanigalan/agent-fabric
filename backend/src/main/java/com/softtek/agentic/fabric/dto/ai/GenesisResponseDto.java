package com.softtek.agentic.fabric.dto.ai;

import java.util.Map;

public record GenesisResponseDto(
    Map<String, String> suggestedFields,
    String summary
) {}
