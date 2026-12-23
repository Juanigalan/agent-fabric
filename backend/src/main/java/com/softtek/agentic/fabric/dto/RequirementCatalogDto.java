package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.RequirementCatalog;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record RequirementCatalogDto(
        UUID id,
        UUID revisionId,
        Map<String, Object> catalog,
        String status,
        Instant createdAt,
        Instant updatedAt
) {
    public static RequirementCatalogDto fromEntity(RequirementCatalog r) {
        return new RequirementCatalogDto(
                r.getId(),
                r.getRevision().getId(),
                r.getCatalog(),
                r.getStatus().name(),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }
}
