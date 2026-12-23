package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.ArchitectureNode;

import java.util.UUID;

public record ArchitectureNodeDto(
        UUID id,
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
) {

    public static ArchitectureNodeDto fromEntity(ArchitectureNode node) {
        return new ArchitectureNodeDto(
                node.getId(),
                node.getNodeId(),
                node.getName(),
                node.getDescription(),
                node.getType().name(),
                node.getResponsibilities(),
                node.getPositionX(),
                node.getPositionY(),
                node.getStatus().name(),
                node.getJustification(),
                node.getSourceField(),
                node.getApproved()
        );
    }
}
