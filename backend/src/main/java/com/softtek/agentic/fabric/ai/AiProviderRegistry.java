package com.softtek.agentic.fabric.ai;

import com.softtek.agentic.fabric.config.AiProperties;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class AiProviderRegistry {

    private final List<AiProvider> providers;
    private final AiProperties properties;

    public AiProviderRegistry(List<AiProvider> providers, AiProperties properties) {
        this.providers = providers;
        this.properties = properties;
    }

    public AiProvider resolve() {
        String configured = properties.getProvider();
        if (configured != null) {
            Optional<AiProvider> explicit = find(configured);
            if (explicit.isPresent() && explicit.get().isAvailable()) {
                return explicit.get();
            }
        }
        return providers.stream()
                .filter(AiProvider::isAvailable)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No AI provider available. Configure ai.provider or set a provider API key."));
    }

    public Optional<AiProvider> find(String name) {
        return providers.stream()
                .filter(p -> p.getName().equalsIgnoreCase(name))
                .findFirst();
    }

    public List<String> availableNames() {
        return providers.stream()
                .filter(AiProvider::isAvailable)
                .map(AiProvider::getName)
                .toList();
    }
}
