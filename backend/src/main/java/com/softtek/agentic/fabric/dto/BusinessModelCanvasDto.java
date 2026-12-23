package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.BusinessModelCanvas;

import java.time.Instant;
import java.util.UUID;

public record BusinessModelCanvasDto(
        UUID id,
        UUID revisionId,
        String customerSegments,
        String valuePropositions,
        String channels,
        String customerRelationships,
        String revenueStreams,
        String keyResources,
        String keyActivities,
        String keyPartnerships,
        String costStructure,
        String status,
        Instant createdAt,
        Instant updatedAt
) {
    public static BusinessModelCanvasDto fromEntity(BusinessModelCanvas b) {
        return new BusinessModelCanvasDto(
                b.getId(),
                b.getRevision().getId(),
                b.getCustomerSegments(),
                b.getValuePropositions(),
                b.getChannels(),
                b.getCustomerRelationships(),
                b.getRevenueStreams(),
                b.getKeyResources(),
                b.getKeyActivities(),
                b.getKeyPartnerships(),
                b.getCostStructure(),
                b.getStatus().name(),
                b.getCreatedAt(),
                b.getUpdatedAt()
        );
    }
}
