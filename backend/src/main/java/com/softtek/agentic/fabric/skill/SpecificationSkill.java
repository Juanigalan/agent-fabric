package com.softtek.agentic.fabric.skill;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Set;

@Component
public class SpecificationSkill implements Skill {

    private static final Set<String> SPEC_FIELDS = Set.of(
            "functional", "architecture", "architectureQuestionnaire", "huRefinement",
            "apmDefinition", "infrastructureDemands", "technicalSolution", "teamSurvey"
    );

    @Override
    public String getName() {
        return "specification-completeness";
    }

    @Override
    public SkillCategory getCategory() {
        return SkillCategory.SPECIFICATION;
    }

    @Override
    public SkillResult execute(SkillContext context) {
        Map<String, String> fields = context.fields() != null ? context.fields() : Map.of();
        long filled = SPEC_FIELDS.stream()
                .filter(f -> fields.get(f) != null && !fields.get(f).isBlank())
                .count();
        boolean ok = filled == SPEC_FIELDS.size();
        return new SkillResult(ok,
                ok ? "Especificación completa" : "Especificación incompleta",
                Map.of("filled", filled, "total", SPEC_FIELDS.size()),
                Map.of("checkedFields", SPEC_FIELDS));
    }
}
