package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.DecisionLog;

import java.time.Instant;
import java.util.UUID;

public record DecisionLogDto(
        UUID id,
        UUID revisionId,
        String decisionCode,
        String title,
        String detail,
        String status,
        Boolean blocking,
        String source,
        String sourceId,
        String owner,
        Instant createdAt,
        Instant updatedAt
) {
    public static DecisionLogDto fromEntity(DecisionLog d) {
        return new DecisionLogDto(
                d.getId(),
                d.getRevision().getId(),
                d.getDecisionCode(),
                d.getTitle(),
                d.getDetail(),
                d.getStatus().name(),
                d.getBlocking(),
                d.getSource(),
                d.getSourceId(),
                d.getOwner(),
                d.getCreatedAt(),
                d.getUpdatedAt()
        );
    }
}
