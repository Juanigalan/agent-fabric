package com.softtek.agentic.fabric.connector;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class JiraMockConnector implements EnterpriseConnector {

    @Override
    public String getName() {
        return "jira";
    }

    @Override
    public boolean isConfigured() {
        return true;
    }

    @Override
    public List<ConnectorCapability> capabilities() {
        return List.of(ConnectorCapability.LIST_WORK_ITEMS, ConnectorCapability.CREATE_WORK_ITEM, ConnectorCapability.READ_WORK_ITEM);
    }

    @Override
    public List<ExternalDocument> listDocuments(Map<String, String> filters) {
        return List.of();
    }

    @Override
    public ExternalDocument readDocument(String documentId) {
        return null;
    }

    @Override
    public List<ExternalWorkItem> listWorkItems(Map<String, String> filters) {
        return List.of(
                new ExternalWorkItem("AF-1", "Jira", "Discovery onboarding", "Investigar necesidad de onboarding.", "Done", "https://mock.jira.com/AF-1"),
                new ExternalWorkItem("AF-2", "Jira", "Definir arquitectura", "Diseñar arquitectura de microservicios.", "In Progress", "https://mock.jira.com/AF-2")
        );
    }

    @Override
    public ExternalWorkItem createWorkItem(String title, String description, Map<String, String> metadata) {
        return new ExternalWorkItem("AF-" + System.currentTimeMillis(), "Jira", title, description, "To Do", "https://mock.jira.com/new");
    }
}
