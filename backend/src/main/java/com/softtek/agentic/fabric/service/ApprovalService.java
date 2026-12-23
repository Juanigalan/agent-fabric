package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.ApprovalRequest;
import com.softtek.agentic.fabric.entity.Approval;
import com.softtek.agentic.fabric.entity.Initiative;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.ApprovalRepository;
import com.softtek.agentic.fabric.repository.InitiativeRepository;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import com.softtek.agentic.fabric.security.Role;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class ApprovalService {

    private static final Logger log = LoggerFactory.getLogger(ApprovalService.class);

    private static final Set<Role> REQUIRED_ROLES = Set.of(
            Role.BUSINESS,
            Role.ARCHITECT,
            Role.TECHNICAL,
            Role.REVIEWER
    );

    private final ApprovalRepository approvalRepository;
    private final RevisionRepository revisionRepository;
    private final InitiativeRepository initiativeRepository;
    private final ObjectMapper objectMapper;

    public ApprovalService(ApprovalRepository approvalRepository,
                           RevisionRepository revisionRepository,
                           InitiativeRepository initiativeRepository,
                           ObjectMapper objectMapper) {
        this.approvalRepository = approvalRepository;
        this.revisionRepository = revisionRepository;
        this.initiativeRepository = initiativeRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<Approval> getApprovalsByRevision(UUID revisionId) {
        return approvalRepository.findByRevisionId(revisionId);
    }

    @Transactional
    public Approval submitApproval(UUID revisionId, Role role, ApprovalRequest request, UserEntity user) {
        if (!user.hasRole(role)) {
            throw new RuntimeException("User does not have role: " + role);
        }

        Revision revision = revisionRepository.findById(revisionId)
                .orElseThrow(() -> new RuntimeException("Revision not found"));

        Approval approval = approvalRepository.findByRevisionIdAndRole(revisionId, role)
                .map(existing -> {
                    existing.setDecision(request.decision());
                    existing.setComment(request.comment());
                    return existing;
                })
                .orElseGet(() -> Approval.builder()
                        .revision(revision)
                        .role(role)
                        .user(user)
                        .decision(request.decision())
                        .comment(request.comment())
                        .build());

        Approval saved = approvalRepository.save(approval);
        checkAndUpdateReadyToBuild(revision);
        return saved;
    }

    @Transactional
    public void checkAndUpdateReadyToBuild(Revision revision) {
        List<Approval> approvals = approvalRepository.findByRevisionId(revision.getId());

        boolean allApproved = REQUIRED_ROLES.stream()
                .allMatch(requiredRole -> approvals.stream()
                        .anyMatch(a -> a.getRole() == requiredRole && a.getDecision() == Approval.Decision.APPROVED));

        Initiative initiative = revision.getInitiative();

        if (allApproved) {
            revision.setState(Revision.State.APPROVED);
            initiative.setStatus(Initiative.Status.READY_TO_BUILD);
        } else {
            if (initiative.getStatus() == Initiative.Status.READY_TO_BUILD) {
                initiative.setStatus(Initiative.Status.IN_REVIEW);
            }
        }

        revisionRepository.save(revision);
        initiativeRepository.save(initiative);
    }

    private static final List<String> CRITICAL_FIELDS = List.of(
            "problem", "objective", "scope", "functional", "architecture",
            "architectureQuestionnaire", "huRefinement", "apmDefinition",
            "infrastructureDemands", "technicalSolution", "teamSurvey"
    );

    private static final List<String> RECOMMENDED_FIELDS = List.of(
            "impact", "users", "volume", "currentProcess",
            "businessRules", "assumptions", "constraints", "kpis",
            "techStack", "integrations", "security", "dataModel",
            "standardPatterns", "securityPatterns", "integrationPatterns",
            "nonFunctional", "edgeCases", "openQuestions"
    );

    @Transactional(readOnly = true)
    public ReadyToBuildCheck checkReadyToBuild(UUID revisionId) {
        List<Approval> approvals = approvalRepository.findByRevisionId(revisionId);
        Revision revision = revisionRepository.findById(revisionId)
                .orElseThrow(() -> new RuntimeException("Revision not found"));

        List<Check> checks = new ArrayList<>();
        List<String> missingCritical = new ArrayList<>();
        List<String> missingRecommended = new ArrayList<>();

        for (Role role : REQUIRED_ROLES) {
            boolean approved = approvals.stream()
                    .anyMatch(a -> a.getRole() == role && a.getDecision() == Approval.Decision.APPROVED);
            if (approved) {
                checks.add(new Check("Aprobación " + role.getDisplayName(), "ok", true, "Aprobado"));
            } else {
                checks.add(new Check("Aprobación " + role.getDisplayName(), "critical", false, "Pendiente"));
                missingCritical.add("Aprobación " + role.getDisplayName());
            }
        }

        Map<String, String> fieldMap;
        try {
            fieldMap = objectMapper.readValue(revision.getFields() != null ? revision.getFields() : "{}",
                    objectMapper.getTypeFactory().constructMapType(Map.class, String.class, String.class));
        } catch (Exception e) {
            log.warn("Failed to parse revision fields as Map<String,String>: {}", e.getMessage());
            fieldMap = Map.of();
        }

        for (String field : CRITICAL_FIELDS) {
            boolean present = fieldMap.get(field) != null && !fieldMap.get(field).trim().isEmpty();
            if (present) {
                checks.add(new Check("Campo crítico: " + field, "ok", true, "Completado"));
            } else {
                checks.add(new Check("Campo crítico: " + field, "critical", false, "Pendiente"));
                missingCritical.add(field);
            }
        }

        for (String field : RECOMMENDED_FIELDS) {
            boolean present = fieldMap.get(field) != null && !fieldMap.get(field).trim().isEmpty();
            if (present) {
                checks.add(new Check("Campo recomendado: " + field, "ok", true, "Completado"));
            } else {
                checks.add(new Check("Campo recomendado: " + field, "recommend", false, "Pendiente"));
                missingRecommended.add(field);
            }
        }

        addArtifactCheck(checks, missingCritical, "Historias de usuario generadas",
                revision.getGeneratedUserStories(), "[]");
        addArtifactCheck(checks, missingCritical, "Backlog generado",
                revision.getGeneratedBacklog(), "{}");
        addArtifactCheck(checks, missingCritical, "OpenAPI generado",
                revision.getGeneratedOpenApi(), "{}");
        addArtifactCheck(checks, missingCritical, "Scaffold generado",
                revision.getGeneratedScaffold(), "{}");

        int done = (int) checks.stream().filter(Check::done).count();
        int total = checks.size();
        int percent = total == 0 ? 0 : (done * 100) / total;
        boolean ready = missingCritical.isEmpty();

        return new ReadyToBuildCheck(ready, missingCritical, missingRecommended, percent, done, total, checks);
    }

    private void addArtifactCheck(List<Check> checks, List<String> missing, String name, String value, String emptyValue) {
        boolean present = value != null && !value.trim().isEmpty() && !emptyValue.equals(value.trim());
        if (present) {
            checks.add(new Check("Artefacto: " + name, "ok", true, "Generado"));
        } else {
            checks.add(new Check("Artefacto: " + name, "critical", false, "Pendiente"));
            missing.add(name);
        }
    }

    public record ReadyToBuildCheck(boolean ready, List<String> missingCritical, List<String> missingRecommended,
                                    int percent, int done, int total, List<Check> checks) {
    }

    public record Check(String name, String level, boolean done, String detail) {
    }
}
