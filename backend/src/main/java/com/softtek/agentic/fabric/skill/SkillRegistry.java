package com.softtek.agentic.fabric.skill;

import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class SkillRegistry {

    private final List<Skill> skills;

    public SkillRegistry(List<Skill> skills) {
        this.skills = skills;
    }

    public List<Skill> findByCategory(SkillCategory category) {
        return skills.stream()
                .filter(s -> s.getCategory() == category)
                .toList();
    }

    public List<Skill> all() {
        return List.copyOf(skills);
    }
}
