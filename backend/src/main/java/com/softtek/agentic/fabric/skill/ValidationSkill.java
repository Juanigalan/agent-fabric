package com.softtek.agentic.fabric.skill;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class ValidationSkill implements Skill {

    @Override
    public String getName() {
        return "basic-consistency";
    }

    @Override
    public SkillCategory getCategory() {
        return SkillCategory.VALIDATION;
    }

    @Override
    public SkillResult execute(SkillContext context) {
        Map<String, String> fields = context.fields() != null ? context.fields() : Map.of();
        List<String> issues = new ArrayList<>();

        if (isBlank(fields.get("problem"))) {
            issues.add("El problema no está definido");
        }
        if (isBlank(fields.get("objective"))) {
            issues.add("El objetivo no está definido");
        }
        if (isBlank(fields.get("scope"))) {
            issues.add("El alcance no está definido");
        }
        if (!isBlank(fields.get("objective")) && !isBlank(fields.get("problem"))
                && fields.get("objective").length() < 10) {
            issues.add("El objetivo parece demasiado corto");
        }

        boolean ok = issues.isEmpty();
        return new SkillResult(ok,
                ok ? "Validación básica superada" : "Se encontraron inconsistencias",
                Map.of("issues", issues),
                Map.of("checkedAt", java.time.Instant.now().toString()));
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
