package com.softtek.agentic.fabric.skill;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SkillEngine {

    private final SkillRegistry registry;

    public SkillEngine(SkillRegistry registry) {
        this.registry = registry;
    }

    public Map<String, SkillResult> runCategory(SkillCategory category, SkillContext context) {
        List<Skill> skills = registry.findByCategory(category);
        Map<String, SkillResult> results = new LinkedHashMap<>();
        for (Skill skill : skills) {
            results.put(skill.getName(), skill.execute(context));
        }
        return results;
    }

    public boolean allPassed(Map<String, SkillResult> results) {
        return results.values().stream().allMatch(SkillResult::success);
    }
}
