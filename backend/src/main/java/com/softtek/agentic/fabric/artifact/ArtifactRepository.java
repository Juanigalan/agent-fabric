package com.softtek.agentic.fabric.artifact;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ArtifactRepository extends JpaRepository<Artifact, UUID> {

    List<Artifact> findByRevisionIdOrderByTypeAscVersionDesc(UUID revisionId);

    List<Artifact> findByRevisionIdAndTypeOrderByVersionDesc(UUID revisionId, ArtifactType type);

    Optional<Artifact> findTopByRevisionIdAndTypeOrderByVersionDesc(UUID revisionId, ArtifactType type);
}
