package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotNull;

import java.util.Map;
import java.util.UUID;

public record SaveGenesisDesignRequest(
        @NotNull UUID revisionId,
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
        String summary
) {
}
