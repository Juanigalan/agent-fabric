package com.softtek.agentic.fabric.skill;

import java.util.Map;
import java.util.UUID;

public record SkillContext(
        UUID projectId,
        UUID initiativeId,
        UUID revisionId,
        Map<String, String> fields,
        Map<String, Object> artifacts,
        Map<String, Object> metadata
) {
}
