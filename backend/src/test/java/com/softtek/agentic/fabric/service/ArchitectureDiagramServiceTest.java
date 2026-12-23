package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.ArchitectureDiagramDto;
import com.softtek.agentic.fabric.dto.ImpactAnalysisRequest;
import com.softtek.agentic.fabric.dto.ImpactAnalysisResponse;
import com.softtek.agentic.fabric.dto.SaveArchitectureDiagramRequest;
import com.softtek.agentic.fabric.artifact.ArtifactRepository;
import com.softtek.agentic.fabric.entity.*;
import com.softtek.agentic.fabric.repository.*;
import com.softtek.agentic.fabric.security.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class ArchitectureDiagramServiceTest {

    @Autowired
    private ArchitectureDiagramService diagramService;

    @Autowired
    private ArchitectureDiagramRepository diagramRepository;

    @Autowired
    private RevisionRepository revisionRepository;

    @Autowired
    private InitiativeRepository initiativeRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private RevisionService revisionService;

    @Autowired
    private ArtifactRepository artifactRepository;

    private UUID revisionId;

    @BeforeEach
    void setUp() {
        artifactRepository.deleteAll();
        diagramRepository.deleteAll();
        revisionRepository.deleteAll();
        initiativeRepository.deleteAll();
        projectRepository.deleteAll();
        userRepository.deleteAll();
        organizationRepository.deleteAll();

        Organization org = organizationRepository.save(Organization.builder()
                .name("Test Org")
                .slug("test-org-" + System.currentTimeMillis())
                .build());
        UserEntity user = userRepository.save(UserEntity.builder()
                .email("test-" + System.currentTimeMillis() + "@example.com")
                .fullName("Test User")
                .organization(org)
                .roles(Set.of(Role.ARCHITECT))
                .build());
        Project project = projectRepository.save(Project.builder()
                .organization(org)
                .name("Test Project")
                .description("Test")
                .build());
        Initiative initiative = initiativeRepository.save(Initiative.builder()
                .project(project)
                .code("TST-001")
                .title("Test Initiative")
                .status(Initiative.Status.DRAFT)
                .createdBy(user)
                .build());
        Revision revision = revisionService.createInitialRevision(initiative, user);
        revisionId = revision.getId();
    }

    @Test
    void saveDiagramCreatesVersionOne() {
        SaveArchitectureDiagramRequest request = new SaveArchitectureDiagramRequest(
                "Arquitectura inicial",
                "Descripción",
                List.of(new SaveArchitectureDiagramRequest.NodeRequest(
                        null, "API Gateway", "Gateway", "GATEWAY", "Ruta todo el tráfico", 100.0, 100.0, "DRAFT", "Seguridad", "architecture", false
                )),
                List.of()
        );

        ArchitectureDiagramDto saved = diagramService.save(revisionId, request);
        assertNotNull(saved.id());
        assertEquals(1, saved.version());
        assertEquals(1, saved.nodes().size());
    }

    @Test
    void analyzeImpactDetectsConnectedNodes() {
        SaveArchitectureDiagramRequest request = new SaveArchitectureDiagramRequest(
                "Arquitectura",
                null,
                List.of(
                        new SaveArchitectureDiagramRequest.NodeRequest("db", "Base de datos", "", "DATABASE", "", 0.0, 0.0, "CONFIRMED", "", "", true),
                        new SaveArchitectureDiagramRequest.NodeRequest("svc", "Servicio", "", "SERVICE", "", 0.0, 0.0, "DRAFT", "", "", false)
                ),
                List.of(new SaveArchitectureDiagramRequest.EdgeRequest(null, "svc", "db", "SYNC", "usa", "", "DRAFT"))
        );
        diagramService.save(revisionId, request);

        ImpactAnalysisResponse impact = diagramService.analyzeImpact(revisionId, new ImpactAnalysisRequest("db", null, null, null));
        assertEquals("Base de datos", impact.changedNodeName());
        assertFalse(impact.impactedElements().isEmpty());
        assertTrue(impact.requiresConfirmation());
    }
}
