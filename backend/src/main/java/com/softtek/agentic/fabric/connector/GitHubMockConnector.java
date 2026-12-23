package com.softtek.agentic.fabric.connector;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class GitHubMockConnector implements EnterpriseConnector {

    @Override
    public String getName() {
        return "github";
    }

    @Override
    public boolean isConfigured() {
        return true;
    }

    @Override
    public List<ConnectorCapability> capabilities() {
        return List.of(ConnectorCapability.LIST_REPOSITORIES, ConnectorCapability.READ_PULL_REQUESTS);
    }

    @Override
    public List<ExternalDocument> listDocuments(Map<String, String> filters) {
        return List.of(
                new ExternalDocument("repo-1", "GitHub", "agentic-fabric-backend", "repository",
                        "Repositorio backend con Spring Boot.", "https://mock.github.com/repo/backend"),
                new ExternalDocument("repo-2", "GitHub", "agentic-fabric-frontend", "repository",
                        "Repositorio frontend con Angular.", "https://mock.github.com/repo/frontend")
        );
    }

    @Override
    public ExternalDocument readDocument(String documentId) {
        return listDocuments(Map.of()).stream()
                .filter(d -> d.id().equals(documentId))
                .findFirst()
                .orElse(null);
    }

    @Override
    public List<ExternalWorkItem> listWorkItems(Map<String, String> filters) {
        return List.of(
                new ExternalWorkItem("pr-1", "GitHub", "Feature: onboarding API", "Implementación del endpoint de onboarding.", "OPEN", "https://mock.github.com/pr/1"),
                new ExternalWorkItem("pr-2", "GitHub", "Fix: validación de campos", "Corrección de validaciones en el frontend.", "MERGED", "https://mock.github.com/pr/2")
        );
    }

    @Override
    public ExternalWorkItem createWorkItem(String title, String description, Map<String, String> metadata) {
        return new ExternalWorkItem("pr-mock-" + System.currentTimeMillis(), "GitHub", title, description, "OPEN", "https://mock.github.com/pr/new");
    }
}
