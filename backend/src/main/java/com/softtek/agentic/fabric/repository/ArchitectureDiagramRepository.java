package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.ArchitectureDiagram;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ArchitectureDiagramRepository extends JpaRepository<ArchitectureDiagram, UUID> {

    List<ArchitectureDiagram> findByRevisionIdOrderByVersionDesc(UUID revisionId);

    Optional<ArchitectureDiagram> findTopByRevisionIdOrderByVersionDesc(UUID revisionId);
}
