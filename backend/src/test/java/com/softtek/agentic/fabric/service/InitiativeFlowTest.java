package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.ApprovalRequest;
import com.softtek.agentic.fabric.dto.CreateInitiativeRequest;
import com.softtek.agentic.fabric.dto.CreateProjectRequest;
import com.softtek.agentic.fabric.dto.UpdateFieldsRequest;
import com.softtek.agentic.fabric.entity.*;
import com.softtek.agentic.fabric.repository.*;
import com.softtek.agentic.fabric.artifact.ArtifactRepository;
import com.softtek.agentic.fabric.security.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class InitiativeFlowTest {

    @Autowired
    private ProjectService projectService;

    @Autowired
    private InitiativeService initiativeService;

    @Autowired
    private RevisionService revisionService;

    @Autowired
    private ApprovalService approvalService;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private InitiativeRepository initiativeRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private com.softtek.agentic.fabric.repository.RevisionRepository revisionRepository;

    @Autowired
    private ArtifactRepository artifactRepository;

    @Autowired
    private ArchitectureDiagramRepository architectureDiagramRepository;

    private UserEntity admin;
    private UserEntity business;
    private UserEntity architect;
    private UserEntity technical;
    private UserEntity reviewer;

    @BeforeEach
    void setUp() {
        artifactRepository.deleteAll();
        architectureDiagramRepository.deleteAll();
        revisionRepository.deleteAll();
        initiativeRepository.deleteAll();
        projectRepository.deleteAll();
        userRepository.deleteAll();
        organizationRepository.deleteAll();

        Organization org = organizationRepository.save(Organization.builder()
                .name("Softtek")
                .slug("softtek")
                .build());

        admin = createUser(org, "admin@softtek.demo", "Admin", Set.of(Role.ADMIN));
        business = createUser(org, "business@softtek.demo", "Business", Set.of(Role.BUSINESS));
        architect = createUser(org, "architect@softtek.demo", "Architect", Set.of(Role.ARCHITECT));
        technical = createUser(org, "technical@softtek.demo", "Technical", Set.of(Role.TECHNICAL));
        reviewer = createUser(org, "reviewer@softtek.demo", "Reviewer", Set.of(Role.REVIEWER));
    }

    private UserEntity createUser(Organization org, String email, String name, Set<Role> roles) {
        return userRepository.save(UserEntity.builder()
                .organization(org)
                .email(email)
                .fullName(name)
                .roles(roles)
                .build());
    }

    @Test
    void fullFlowFromProjectToReadyToBuild() throws Exception {
        // Crear proyecto
        Project project = projectService.createProject(
                admin.getOrganization().getId(),
                new CreateProjectRequest("Santander Onboarding", "Automatización de onboarding", "banking"),
                admin
        );
        assertNotNull(project.getId());

        // Crear iniciativa
        Initiative initiative = initiativeService.createInitiative(
                new CreateInitiativeRequest(project.getId(), "ONB-001", "Onboarding digital"),
                business
        );
        assertEquals(1, initiative.getCurrentRevision());

        // Editar campos críticos
        Revision current = revisionService.getCurrentRevision(initiative.getId());
        Map<String, String> fields = new LinkedHashMap<>();
        fields.put("problem", "El cliente quiere automatizar onboarding");
        fields.put("objective", "Reducir tiempo de onboarding");
        fields.put("scope", "Clientes retail");
        fields.put("functional", "Como cliente quiero completar onboarding digitalmente");
        fields.put("architecture", "Microservicios con API REST");
        fields.put("architectureQuestionnaire", "Respuestas del cuestionario");
        fields.put("huRefinement", "Historias refinadas");
        fields.put("apmDefinition", "APM Onboarding");
        fields.put("infrastructureDemands", "API Gateway, base de datos");
        fields.put("technicalSolution", "Solucion tecnica detallada");
        fields.put("teamSurvey", "Encuesta interna");

        Revision updated = revisionService.updateFields(
                current.getId(),
                new UpdateFieldsRequest(fields, "[{\"text\":\"¿Cuántos usuarios?\"}]"),
                business
        );
        assertTrue(updated.getFields().contains("El cliente quiere automatizar onboarding"));

        // Simular artefactos generados
        revisionService.saveUserStories(current.getId(), "{\"stories\":[{\"id\":\"US-1\",\"title\":\"Onboarding digital\"}]}");
        revisionService.saveBacklog(current.getId(), "{\"epics\":[{\"id\":\"EP-1\",\"title\":\"Onboarding\"}]}");
        revisionService.saveOpenApi(current.getId(), "{\"openApiSpec\":\"openapi: 3.0.0\",\"sequenceDiagram\":\"sequenceDiagram\nA->>B: test\"}");

        // Publicar revisión
        Revision published = revisionService.publishRevision(current.getId());
        assertEquals(Revision.State.PUBLISHED, published.getState());

        // Aprobar por todos los roles
        approvalService.submitApproval(current.getId(), Role.BUSINESS, new ApprovalRequest(Approval.Decision.APPROVED, "OK"), business);
        approvalService.submitApproval(current.getId(), Role.ARCHITECT, new ApprovalRequest(Approval.Decision.APPROVED, "OK"), architect);
        approvalService.submitApproval(current.getId(), Role.TECHNICAL, new ApprovalRequest(Approval.Decision.APPROVED, "OK"), technical);
        approvalService.submitApproval(current.getId(), Role.REVIEWER, new ApprovalRequest(Approval.Decision.APPROVED, "OK"), reviewer);

        // Verificar Ready to Build
        ApprovalService.ReadyToBuildCheck check = approvalService.checkReadyToBuild(current.getId());
        assertTrue(check.ready());

        Initiative finalInitiative = initiativeService.getInitiative(initiative.getId());
        assertEquals(Initiative.Status.READY_TO_BUILD, finalInitiative.getStatus());
    }
}
