package com.softtek.agentic.fabric.validation;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.service.ApprovalService;
import com.softtek.agentic.fabric.service.RevisionService;
import com.softtek.agentic.fabric.skill.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ValidationService {

    private final RevisionService revisionService;
    private final ApprovalService approvalService;
    private final SkillEngine skillEngine;
    private final ObjectMapper objectMapper;

    public ValidationService(RevisionService revisionService, ApprovalService approvalService,
                             SkillEngine skillEngine, ObjectMapper objectMapper) {
        this.revisionService = revisionService;
        this.approvalService = approvalService;
        this.skillEngine = skillEngine;
        this.objectMapper = objectMapper;
    }

    public ValidationReport validateRevision(UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        ApprovalService.ReadyToBuildCheck ready = approvalService.checkReadyToBuild(revisionId);

        Map<String, String> fields;
        try {
            fields = objectMapper.readValue(revision.getFields(), new com.fasterxml.jackson.core.type.TypeReference<>() {});
        } catch (Exception e) {
            fields = Map.of();
        }

        SkillContext context = new SkillContext(
                revision.getInitiative().getProject().getId(),
                revision.getInitiative().getId(),
                revisionId,
                fields,
                Map.of(),
                Map.of()
        );

        Map<String, SkillResult> skillResults = new java.util.LinkedHashMap<>();
        skillResults.putAll(skillEngine.runCategory(SkillCategory.DISCOVERY, context));
        skillResults.putAll(skillEngine.runCategory(SkillCategory.SPECIFICATION, context));
        skillResults.putAll(skillEngine.runCategory(SkillCategory.VALIDATION, context));

        List<String> recommendations = new ArrayList<>();
        if (!ready.missingCritical().isEmpty()) {
            recommendations.add("Completar los campos críticos antes de aprobar: " + String.join(", ", ready.missingCritical()));
        }
        if (!ready.missingRecommended().isEmpty()) {
            recommendations.add("Considerar completar campos recomendados: " + String.join(", ", ready.missingRecommended()));
        }
        skillResults.values().stream()
                .filter(r -> !r.success())
                .forEach(r -> recommendations.add(r.message()));

        return new ValidationReport(
                Instant.now(),
                ready.ready(),
                ready.missingCritical(),
                ready.missingRecommended(),
                skillResults,
                recommendations
        );
    }
}
