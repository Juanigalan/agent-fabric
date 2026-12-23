package com.softtek.agentic.fabric.dto.ai;

public record OpenApiResponseDto(
    String openApiSpec,
    String sequenceDiagram,
    String summary
) {}
