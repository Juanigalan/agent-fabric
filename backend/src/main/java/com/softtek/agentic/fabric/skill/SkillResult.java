package com.softtek.agentic.fabric.skill;

import java.util.Map;

public record SkillResult(
        boolean success,
        String message,
        Map<String, Object> output,
        Map<String, Object> trace
) {
    public static SkillResult ok(String message, Map<String, Object> output) {
        return new SkillResult(true, message, output, Map.of());
    }

    public static SkillResult fail(String message) {
        return new SkillResult(false, message, Map.of(), Map.of());
    }
}
