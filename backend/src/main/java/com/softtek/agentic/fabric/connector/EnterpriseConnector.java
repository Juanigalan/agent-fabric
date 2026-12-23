package com.softtek.agentic.fabric.connector;

import java.util.List;
import java.util.Map;

public interface EnterpriseConnector {

    String getName();

    boolean isConfigured();

    List<ConnectorCapability> capabilities();

    List<ExternalDocument> listDocuments(Map<String, String> filters);

    ExternalDocument readDocument(String documentId);

    List<ExternalWorkItem> listWorkItems(Map<String, String> filters);

    ExternalWorkItem createWorkItem(String title, String description, Map<String, String> metadata);
}
