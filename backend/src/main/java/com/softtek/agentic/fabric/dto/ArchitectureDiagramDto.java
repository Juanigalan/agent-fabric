package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.ArchitectureDiagram;

import java.util.List;
import java.util.UUID;

public record ArchitectureDiagramDto(
        UUID id,
        UUID revisionId,
        String name,
        String description,
        String status,
        Integer version,
        List<ArchitectureNodeDto> nodes,
        List<ArchitectureEdgeDto> edges
) {

    public static ArchitectureDiagramDto fromEntity(ArchitectureDiagram diagram) {
        return new ArchitectureDiagramDto(
                diagram.getId(),
                diagram.getRevision().getId(),
                diagram.getName(),
                diagram.getDescription(),
                diagram.getStatus().name(),
                diagram.getVersion(),
                diagram.getNodes().stream().map(ArchitectureNodeDto::fromEntity).toList(),
                diagram.getEdges().stream().map(ArchitectureEdgeDto::fromEntity).toList()
        );
    }
}
