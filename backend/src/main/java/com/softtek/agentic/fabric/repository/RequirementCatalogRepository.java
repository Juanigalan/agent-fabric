package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.RequirementCatalog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface RequirementCatalogRepository extends JpaRepository<RequirementCatalog, UUID> {
    Optional<RequirementCatalog> findByRevisionId(UUID revisionId);
}
