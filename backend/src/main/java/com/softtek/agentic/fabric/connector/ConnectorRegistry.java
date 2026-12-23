package com.softtek.agentic.fabric.connector;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class ConnectorRegistry {

    private final List<EnterpriseConnector> connectors;

    public ConnectorRegistry(List<EnterpriseConnector> connectors) {
        this.connectors = connectors;
    }

    public List<EnterpriseConnector> available() {
        return connectors.stream()
                .filter(EnterpriseConnector::isConfigured)
                .toList();
    }

    public Optional<EnterpriseConnector> find(String name) {
        return connectors.stream()
                .filter(c -> c.getName().equalsIgnoreCase(name))
                .findFirst();
    }
}
