package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.TraceLink;

import java.time.Instant;
import java.util.UUID;

public record TraceLinkDto(
        UUID id,
        UUID revisionId,
        String sourceType,
        String sourceId,
        String targetType,
        String targetId,
        String linkType,
        String status,
        String justification,
        Instant createdAt,
        Instant updatedAt
) {
    public static TraceLinkDto fromEntity(TraceLink t) {
        return new TraceLinkDto(
                t.getId(),
                t.getRevision().getId(),
                t.getSourceType(),
                t.getSourceId(),
                t.getTargetType(),
                t.getTargetId(),
                t.getLinkType().name(),
                t.getStatus().name(),
                t.getJustification(),
                t.getCreatedAt(),
                t.getUpdatedAt()
        );
    }
}
