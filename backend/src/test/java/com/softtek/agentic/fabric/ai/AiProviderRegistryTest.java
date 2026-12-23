package com.softtek.agentic.fabric.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.config.AiProperties;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AiProviderRegistryTest {

    @Test
    void resolvesOllamaByDefaultWhenNoKeysConfigured() {
        AiProperties properties = new AiProperties();
        properties.setProvider("ollama");

        List<AiProvider> providers = List.of(
                new OllamaAiProvider(properties, new ObjectMapper()),
                new GroqAiProvider(properties, new ObjectMapper())
        );

        AiProviderRegistry registry = new AiProviderRegistry(providers, properties);
        AiProvider resolved = registry.resolve();
        assertEquals("ollama", resolved.getName());
    }

    @Test
    void resolvesExplicitProviderWhenConfigured() {
        AiProperties properties = new AiProperties();
        properties.setProvider("groq");
        properties.getGroq().setApiKey("test-key");

        List<AiProvider> providers = List.of(
                new OllamaAiProvider(properties, new ObjectMapper()),
                new GroqAiProvider(properties, new ObjectMapper())
        );

        AiProviderRegistry registry = new AiProviderRegistry(providers, properties);
        AiProvider resolved = registry.resolve();
        assertEquals("groq", resolved.getName());
    }
}
