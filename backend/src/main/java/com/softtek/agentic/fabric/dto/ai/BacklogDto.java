package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record BacklogDto(
        String summary,
        List<EpicDto> epics
) {
}
