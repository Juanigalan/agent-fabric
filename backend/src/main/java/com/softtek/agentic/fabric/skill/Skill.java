package com.softtek.agentic.fabric.skill;

import java.util.Map;

public interface Skill {

    String getName();

    SkillCategory getCategory();

    SkillResult execute(SkillContext context);

    default boolean supports(String stage) {
        return getCategory().name().equalsIgnoreCase(stage);
    }
}
