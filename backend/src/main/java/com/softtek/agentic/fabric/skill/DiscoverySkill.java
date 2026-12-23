package com.softtek.agentic.fabric.skill;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Set;

@Component
public class DiscoverySkill implements Skill {

    private static final Set<String> DISCOVERY_FIELDS = Set.of(
            "problem", "objective", "scope", "impact", "users", "volume",
            "currentProcess", "businessRules", "assumptions", "constraints", "kpis"
    );

    @Override
    public String getName() {
        return "discovery-completeness";
    }

    @Override
    public SkillCategory getCategory() {
        return SkillCategory.DISCOVERY;
    }

    @Override
    public SkillResult execute(SkillContext context) {
        Map<String, String> fields = context.fields() != null ? context.fields() : Map.of();
        long filled = DISCOVERY_FIELDS.stream()
                .filter(f -> fields.get(f) != null && !fields.get(f).isBlank())
                .count();
        boolean ok = filled >= 4;
        return new SkillResult(ok,
                ok ? "Discovery tiene suficiente información" : "Discovery incompleto",
                Map.of("filled", filled, "total", DISCOVERY_FIELDS.size(), "required", 4),
                Map.of("checkedFields", DISCOVERY_FIELDS));
    }
}
