package com.softtek.agentic.fabric.dto;

import jakarta.validation.constraints.NotNull;

import java.util.Map;

public record UpdateFieldsRequest(
        @NotNull Map<String, String> fields,
        String openItems
) {
}
