package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotNull;

import java.util.Map;
import java.util.UUID;

public record SaveRequirementCatalogRequest(
        @NotNull UUID revisionId,
        @NotNull Map<String, Object> catalog,
        String status
) {
}
