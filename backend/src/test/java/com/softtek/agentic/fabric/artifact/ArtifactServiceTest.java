package com.softtek.agentic.fabric.artifact;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.entity.*;
import com.softtek.agentic.fabric.repository.*;
import com.softtek.agentic.fabric.security.Role;
import com.softtek.agentic.fabric.service.RevisionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class ArtifactServiceTest {

    @Autowired
    private ArtifactService artifactService;

    @Autowired
    private ArtifactRepository artifactRepository;

    @Autowired
    private RevisionService revisionService;

    @Autowired
    private com.softtek.agentic.fabric.repository.RevisionRepository revisionRepository;

    @Autowired
    private InitiativeRepository initiativeRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private UserRepository userRepository;

    private UUID revisionId;

    @BeforeEach
    void setUp() {
        artifactRepository.deleteAll();
        revisionRepository.deleteAll();
        initiativeRepository.deleteAll();
        projectRepository.deleteAll();
        userRepository.deleteAll();
        organizationRepository.deleteAll();

        Organization org = Organization.builder().name("Test Org").slug("test-org-" + System.currentTimeMillis()).build();
        organizationRepository.save(org);
        UserEntity user = UserEntity.builder()
                .email("test-" + System.currentTimeMillis() + "@example.com")
                .fullName("Test User")
                .organization(org)
                .roles(Set.of(Role.BUSINESS))
                .build();
        userRepository.save(user);
        Project project = Project.builder()
                .organization(org)
                .name("Test Project")
                .description("Test project description")
                .build();
        projectRepository.save(project);
        Initiative initiative = Initiative.builder()
                .project(project)
                .code("TST-001")
                .title("Test Initiative")
                .status(Initiative.Status.DRAFT)
                .createdBy(user)
                .build();
        initiativeRepository.save(initiative);
        Revision revision = revisionService.createInitialRevision(initiative, user);
        revisionId = revision.getId();
    }

    @Test
    void createArtifactIncreasesVersion() {
        artifactService.createOrUpdate(revisionId, ArtifactType.USER_STORIES, "Historias", "Resumen", Map.of("x", "y"), "AI", "groq");
        artifactService.createOrUpdate(revisionId, ArtifactType.USER_STORIES, "Historias v2", "Resumen 2", Map.of("x", "z"), "AI", "groq");

        var artifacts = artifactService.findByRevision(revisionId);
        assertEquals(2, artifacts.size());
        assertEquals(2, artifacts.get(0).getVersion());
        assertNotNull(artifacts.get(0).getPreviousArtifactId());
    }

    @Test
    void updateArtifactStatus() {
        Artifact artifact = artifactService.createOrUpdate(revisionId, ArtifactType.BACKLOG, "Backlog", "Resumen", Map.of(), "AI", "groq");
        Artifact updated = artifactService.updateStatus(artifact.getId(), ArtifactStatus.APPROVED);
        assertEquals(ArtifactStatus.APPROVED, updated.getStatus());
    }
}
