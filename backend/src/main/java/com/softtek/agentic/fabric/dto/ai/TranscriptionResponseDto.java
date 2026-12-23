package com.softtek.agentic.fabric.dto.ai;

import java.util.Map;

public record TranscriptionResponseDto(
    Map<String, String> suggestedFields,
    String summary,
    String reasoning
) {}
