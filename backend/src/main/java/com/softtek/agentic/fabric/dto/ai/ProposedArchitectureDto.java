package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record ProposedArchitectureDto(
        List<ProposedNode> nodes,
        List<ProposedEdge> edges,
        List<String> ambiguities,
        List<String> missingInfo
) {

    public record ProposedNode(
            String name,
            String type,
            String description,
            String confidence,
            String justification
    ) {}

    public record ProposedEdge(
            String sourceName,
            String targetName,
            String type,
            String label,
            String confidence
    ) {}
}
