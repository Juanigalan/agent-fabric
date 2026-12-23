package com.softtek.agentic.fabric.dto;

import java.util.List;

public record ImpactAnalysisResponse(
        String changedNodeId,
        String changedNodeName,
        List<ImpactedElement> impactedElements,
        List<String> recommendations,
        boolean requiresConfirmation
) {

    public record ImpactedElement(
            String elementType,
            String elementId,
            String elementName,
            String impactDescription,
            String severity
    ) {}
}
