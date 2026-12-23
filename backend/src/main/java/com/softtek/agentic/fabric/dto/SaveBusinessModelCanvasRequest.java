package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record SaveBusinessModelCanvasRequest(
        @NotNull UUID revisionId,
        String customerSegments,
        String valuePropositions,
        String channels,
        String customerRelationships,
        String revenueStreams,
        String keyResources,
        String keyActivities,
        String keyPartnerships,
        String costStructure,
        String status
) {
}
