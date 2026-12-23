package com.softtek.agentic.fabric.connector;

public record ExternalWorkItem(
        String id,
        String source,
        String title,
        String description,
        String status,
        String url
) {
}
