package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record GoFabricPackageDto(
    String summary,
    List<GoFabricFile> files
) {
    public record GoFabricFile(
        String path,
        String content
    ) {}
}
