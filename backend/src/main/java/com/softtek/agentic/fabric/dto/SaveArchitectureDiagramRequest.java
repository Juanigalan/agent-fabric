package com.softtek.agentic.fabric.dto;

import java.util.List;

public record SaveArchitectureDiagramRequest(
        String name,
        String description,
        List<NodeRequest> nodes,
        List<EdgeRequest> edges
) {

    public record NodeRequest(
            String nodeId,
            String name,
            String description,
            String type,
            String responsibilities,
            Double positionX,
            Double positionY,
            String status,
            String justification,
            String sourceField,
            Boolean approved
    ) {}

    public record EdgeRequest(
            String edgeId,
            String sourceNodeId,
            String targetNodeId,
            String type,
            String label,
            String compatibilityWarnings,
            String status
    ) {}
}
