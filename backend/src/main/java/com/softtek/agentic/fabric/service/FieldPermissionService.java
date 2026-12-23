package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.security.Role;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Set;

@Service
public class FieldPermissionService {

    private static final Map<String, Set<Role>> FIELD_ROLES = Map.ofEntries(
        Map.entry("problem", Set.of(Role.BUSINESS, Role.ADMIN)),
        Map.entry("impact", Set.of(Role.BUSINESS, Role.ADMIN)),
        Map.entry("objective", Set.of(Role.BUSINESS, Role.ADMIN)),
        Map.entry("users", Set.of(Role.BUSINESS, Role.ADMIN)),
        Map.entry("volume", Set.of(Role.BUSINESS, Role.ADMIN)),
        Map.entry("currentProcess", Set.of(Role.BUSINESS, Role.ADMIN)),

        Map.entry("scope", Set.of(Role.BUSINESS, Role.ARCHITECT, Role.ADMIN)),
        Map.entry("businessRules", Set.of(Role.BUSINESS, Role.ADMIN)),
        Map.entry("assumptions", Set.of(Role.BUSINESS, Role.ARCHITECT, Role.ADMIN)),
        Map.entry("constraints", Set.of(Role.BUSINESS, Role.ARCHITECT, Role.ADMIN)),
        Map.entry("kpis", Set.of(Role.BUSINESS, Role.ADMIN)),

        Map.entry("architecture", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("techStack", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("integrations", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("security", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("dataModel", Set.of(Role.ARCHITECT, Role.ADMIN)),

        Map.entry("architectureQuestionnaire", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("huRefinement", Set.of(Role.ARCHITECT, Role.BUSINESS, Role.ADMIN)),
        Map.entry("apmDefinition", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("infrastructureDemands", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("technicalSolution", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("standardPatterns", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("securityPatterns", Set.of(Role.ARCHITECT, Role.ADMIN)),
        Map.entry("integrationPatterns", Set.of(Role.ARCHITECT, Role.ADMIN)),

        Map.entry("functional", Set.of(Role.TECHNICAL, Role.ADMIN)),
        Map.entry("teamSurvey", Set.of(Role.BUSINESS, Role.TECHNICAL, Role.ARCHITECT, Role.ADMIN)),
        Map.entry("edgeCases", Set.of(Role.TECHNICAL, Role.ADMIN)),

        Map.entry("nonFunctional", Set.of(Role.REVIEWER, Role.ADMIN)),
        Map.entry("openQuestions", Set.of(Role.REVIEWER, Role.ADMIN))
    );

    public boolean canEditField(UserEntity user, String field) {
        if (user == null) return false;
        Set<Role> allowed = FIELD_ROLES.get(field);
        if (allowed == null) return user.hasRole(Role.ADMIN);
        return user.getRoles().stream().anyMatch(allowed::contains);
    }

    public void validateFieldPermissions(UserEntity user, Map<String, String> fields) {
        if (user.hasRole(Role.ADMIN)) return;
        for (String field : fields.keySet()) {
            if (!canEditField(user, field)) {
                throw new org.springframework.security.access.AccessDeniedException(
                    "El usuario no tiene permiso para editar el campo: " + field
                );
            }
        }
    }
}
