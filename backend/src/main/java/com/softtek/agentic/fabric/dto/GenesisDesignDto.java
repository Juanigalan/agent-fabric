package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.GenesisDesign;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record GenesisDesignDto(
        UUID id,
        UUID revisionId,
        String deployment,
        String cloudProvider,
        String usersChannel,
        String integrationProfile,
        String dataType,
        String securityProfile,
        Map<String, Object> patterns,
        Map<String, Object> infrastructure,
        Map<String, Object> security,
        Map<String, Object> integrations,
        String summary,
        Instant createdAt,
        Instant updatedAt
) {
    public static GenesisDesignDto fromEntity(GenesisDesign g) {
        return new GenesisDesignDto(
                g.getId(),
                g.getRevision().getId(),
                g.getDeployment(),
                g.getCloudProvider(),
                g.getUsersChannel(),
                g.getIntegrationProfile(),
                g.getDataType(),
                g.getSecurityProfile(),
                g.getPatterns(),
                g.getInfrastructure(),
                g.getSecurity(),
                g.getIntegrations(),
                g.getSummary(),
                g.getCreatedAt(),
                g.getUpdatedAt()
        );
    }
}
