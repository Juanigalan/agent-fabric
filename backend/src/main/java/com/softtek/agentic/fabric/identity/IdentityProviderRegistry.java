package com.softtek.agentic.fabric.identity;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class IdentityProviderRegistry {

    private final List<IdentityProvider> providers;

    public IdentityProviderRegistry(List<IdentityProvider> providers) {
        this.providers = providers;
    }

    public Optional<IdentityProvider> resolve() {
        return providers.stream()
                .filter(IdentityProvider::isEnabled)
                .findFirst();
    }

    public Optional<IdentityProvider> find(String name) {
        return providers.stream()
                .filter(p -> p.getName().equalsIgnoreCase(name))
                .findFirst();
    }
}
