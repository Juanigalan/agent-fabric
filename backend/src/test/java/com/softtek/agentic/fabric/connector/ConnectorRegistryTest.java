package com.softtek.agentic.fabric.connector;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ConnectorRegistryTest {

    private final ConnectorRegistry registry = new ConnectorRegistry(List.of(
            new MicrosoftGraphMockConnector(),
            new GitHubMockConnector(),
            new JiraMockConnector()
    ));

    @Test
    void allConfiguredConnectorsAreAvailable() {
        List<EnterpriseConnector> available = registry.available();
        assertEquals(3, available.size());
    }

    @Test
    void microsoftGraphReturnsMockDocuments() {
        EnterpriseConnector connector = registry.find("microsoft-graph").orElseThrow();
        List<ExternalDocument> docs = connector.listDocuments(java.util.Map.of());
        assertEquals(2, docs.size());
        assertTrue(docs.get(0).content().contains("onboarding"));
    }

    @Test
    void jiraReturnsMockWorkItems() {
        EnterpriseConnector connector = registry.find("jira").orElseThrow();
        List<ExternalWorkItem> items = connector.listWorkItems(java.util.Map.of());
        assertFalse(items.isEmpty());
        assertEquals("Jira", items.get(0).source());
    }
}
