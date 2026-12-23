package com.softtek.agentic.fabric.connector;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class MicrosoftGraphMockConnector implements EnterpriseConnector {

    @Override
    public String getName() {
        return "microsoft-graph";
    }

    @Override
    public boolean isConfigured() {
        return true;
    }

    @Override
    public List<ConnectorCapability> capabilities() {
        return List.of(ConnectorCapability.LIST_DOCUMENTS, ConnectorCapability.READ_DOCUMENT);
    }

    @Override
    public List<ExternalDocument> listDocuments(Map<String, String> filters) {
        return List.of(
                new ExternalDocument("sharepoint-1", "SharePoint", "Requisitos_Onboarding_v1.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        "Mock content: el cliente quiere automatizar el onboarding de clientes retail.", "https://mock.sharepoint.com/doc1"),
                new ExternalDocument("onedrive-1", "OneDrive", "Arquitectura_API.pdf", "application/pdf",
                        "Mock content: arquitectura propuesta con microservicios y API REST.", "https://mock.onedrive.com/doc1")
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
        return List.of();
    }

    @Override
    public ExternalWorkItem createWorkItem(String title, String description, Map<String, String> metadata) {
        throw new UnsupportedOperationException("Microsoft Graph mock no soporta crear work items");
    }
}
