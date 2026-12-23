package com.softtek.agentic.fabric.artifact;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.service.RevisionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class ArtifactService {

    private final ArtifactRepository artifactRepository;
    private final RevisionService revisionService;
    private final ObjectMapper objectMapper;

    public ArtifactService(ArtifactRepository artifactRepository, RevisionService revisionService, ObjectMapper objectMapper) {
        this.artifactRepository = artifactRepository;
        this.revisionService = revisionService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<Artifact> findByRevision(UUID revisionId) {
        return artifactRepository.findByRevisionIdOrderByTypeAscVersionDesc(revisionId);
    }

    @Transactional(readOnly = true)
    public Optional<Artifact> findLatest(UUID revisionId, ArtifactType type) {
        return artifactRepository.findTopByRevisionIdAndTypeOrderByVersionDesc(revisionId, type);
    }

    @Transactional
    public Artifact createOrUpdate(UUID revisionId, ArtifactType type, String name, String summary, Object content, String source, String sourceType) {
        Revision revision = revisionService.getRevision(revisionId);
        Optional<Artifact> previous = artifactRepository.findTopByRevisionIdAndTypeOrderByVersionDesc(revisionId, type);

        String contentJson;
        try {
            contentJson = objectMapper.writeValueAsString(content);
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize artifact content", e);
        }

        Integer nextVersion = previous.map(a -> a.getVersion() + 1).orElse(1);
        Artifact artifact = Artifact.builder()
                .revision(revision)
                .type(type)
                .name(name)
                .summary(summary)
                .content(contentJson)
                .source(source)
                .sourceType(sourceType)
                .status(ArtifactStatus.DRAFT)
                .version(nextVersion)
                .previousArtifactId(previous.map(Artifact::getId).orElse(null))
                .build();

        return artifactRepository.save(artifact);
    }

    @Transactional
    public Artifact updateStatus(UUID artifactId, ArtifactStatus status) {
        Artifact artifact = artifactRepository.findById(artifactId)
                .orElseThrow(() -> new RuntimeException("Artifact not found"));
        artifact.setStatus(status);
        return artifactRepository.save(artifact);
    }
}
