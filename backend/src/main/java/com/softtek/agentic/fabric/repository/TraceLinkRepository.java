package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.TraceLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TraceLinkRepository extends JpaRepository<TraceLink, UUID> {
    List<TraceLink> findByRevisionId(UUID revisionId);
    List<TraceLink> findByRevisionIdAndSourceTypeAndSourceId(UUID revisionId, String sourceType, String sourceId);
    List<TraceLink> findByRevisionIdAndTargetTypeAndTargetId(UUID revisionId, String targetType, String targetId);
}
