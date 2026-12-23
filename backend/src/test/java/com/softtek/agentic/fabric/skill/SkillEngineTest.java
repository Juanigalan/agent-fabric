package com.softtek.agentic.fabric.skill;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class SkillEngineTest {

    private final SkillRegistry registry = new SkillRegistry(List.of(
            new DiscoverySkill(),
            new SpecificationSkill(),
            new ValidationSkill()
    ));
    private final SkillEngine engine = new SkillEngine(registry);

    @Test
    void discoverySkillDetectsMissingFields() {
        SkillContext context = new SkillContext(null, null, null, Map.of(), Map.of(), Map.of());
        Map<String, SkillResult> results = engine.runCategory(SkillCategory.DISCOVERY, context);
        assertTrue(results.containsKey("discovery-completeness"));
        assertFalse(results.get("discovery-completeness").success());
    }

    @Test
    void validationSkillReportsMissingProblemAndObjective() {
        SkillContext context = new SkillContext(null, null, null, Map.of(), Map.of(), Map.of());
        Map<String, SkillResult> results = engine.runCategory(SkillCategory.VALIDATION, context);
        assertTrue(results.get("basic-consistency").output().containsKey("issues"));
    }
}
