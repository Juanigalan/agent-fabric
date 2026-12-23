package com.softtek.agentic.fabric.connector;

public record ExternalDocument(
        String id,
        String source,
        String name,
        String contentType,
        String content,
        String url
) {
}
