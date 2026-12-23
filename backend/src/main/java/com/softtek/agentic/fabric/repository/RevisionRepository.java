package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.Revision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RevisionRepository extends JpaRepository<Revision, UUID> {
    List<Revision> findByInitiativeIdOrderByRevisionNumberDesc(UUID initiativeId);
    Optional<Revision> findTopByInitiativeIdOrderByRevisionNumberDesc(UUID initiativeId);
}
