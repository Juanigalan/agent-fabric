package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.BusinessModelCanvas;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusinessModelCanvasRepository extends JpaRepository<BusinessModelCanvas, UUID> {
    Optional<BusinessModelCanvas> findByRevisionId(UUID revisionId);
}
