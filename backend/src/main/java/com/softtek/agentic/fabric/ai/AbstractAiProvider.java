package com.softtek.agentic.fabric.ai;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.client.RestClient;

public abstract class AbstractAiProvider implements AiProvider {

    protected final Logger log = LoggerFactory.getLogger(getClass());
    protected final RestClient restClient;

    protected AbstractAiProvider() {
        this.restClient = RestClient.create();
    }

    protected String extractJson(String raw) {
        return extractJsonStatic(raw);
    }

    public static String extractJsonStatic(String raw) {
        if (raw == null) {
            return "{}";
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int start = trimmed.indexOf("\n");
            int end = trimmed.lastIndexOf("```");
            if (start > 0 && end > start) {
                trimmed = trimmed.substring(start, end).trim();
            } else if (start > 0) {
                trimmed = trimmed.substring(start).trim();
            }
        }
        return trimmed;
    }
}
