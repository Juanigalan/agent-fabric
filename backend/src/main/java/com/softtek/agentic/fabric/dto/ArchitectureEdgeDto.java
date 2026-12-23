package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.ArchitectureEdge;

import java.util.UUID;

public record ArchitectureEdgeDto(
        UUID id,
        String edgeId,
        String sourceNodeId,
        String targetNodeId,
        String type,
        String label,
        String compatibilityWarnings,
        String status
) {

    public static ArchitectureEdgeDto fromEntity(ArchitectureEdge edge) {
        return new ArchitectureEdgeDto(
                edge.getId(),
                edge.getEdgeId(),
                edge.getSourceNodeId(),
                edge.getTargetNodeId(),
                edge.getType().name(),
                edge.getLabel(),
                edge.getCompatibilityWarnings(),
                edge.getStatus().name()
        );
    }
}
