package com.softtek.agentic.fabric.connector;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/connectors")
public class ConnectorController {

    private final ConnectorRegistry registry;

    public ConnectorController(ConnectorRegistry registry) {
        this.registry = registry;
    }

    @GetMapping
    public ResponseEntity<List<String>> listConnectors() {
        return ResponseEntity.ok(registry.available().stream().map(EnterpriseConnector::getName).toList());
    }

    @GetMapping("/{name}/documents")
    public ResponseEntity<List<ExternalDocument>> listDocuments(@PathVariable String name, @RequestParam Map<String, String> filters) {
        return registry.find(name)
                .map(c -> ResponseEntity.ok(c.listDocuments(filters)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{name}/documents/{documentId}")
    public ResponseEntity<ExternalDocument> readDocument(@PathVariable String name, @PathVariable String documentId) {
        return registry.find(name)
                .map(c -> ResponseEntity.ok(c.readDocument(documentId)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{name}/work-items")
    public ResponseEntity<List<ExternalWorkItem>> listWorkItems(@PathVariable String name, @RequestParam Map<String, String> filters) {
        return registry.find(name)
                .map(c -> ResponseEntity.ok(c.listWorkItems(filters)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{name}/work-items")
    public ResponseEntity<ExternalWorkItem> createWorkItem(@PathVariable String name, @RequestBody CreateWorkItemRequest request) {
        return registry.find(name)
                .map(c -> ResponseEntity.ok(c.createWorkItem(request.title(), request.description(), request.metadata())))
                .orElse(ResponseEntity.notFound().build());
    }

    public record CreateWorkItemRequest(String title, String description, Map<String, String> metadata) {
    }
}
