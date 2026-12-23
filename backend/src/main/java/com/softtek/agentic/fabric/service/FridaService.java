package com.softtek.agentic.fabric.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.entity.Revision;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class FridaService {

    private static final Logger log = LoggerFactory.getLogger(FridaService.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final RevisionService revisionService;
    private final Map<String, String> ticketStatus = new ConcurrentHashMap<>();

    public FridaService(ObjectMapper objectMapper, RevisionService revisionService) {
        this.restClient = RestClient.builder().build();
        this.objectMapper = objectMapper;
        this.revisionService = revisionService;
    }

    public Map<String, Object> sendPackage(UUID revisionId) {
        log.info("Sending package to Frida Autonomous Engineering for revision {}", revisionId);
        try {
            Revision revision = revisionService.getRevision(revisionId);
            Map<String, Object> payload = Map.of(
                    "revisionId", revisionId.toString(),
                    "title", revision.getInitiative().getTitle(),
                    "code", revision.getInitiative().getCode(),
                    "fields", objectMapper.readValue(revision.getFields(), JsonNode.class),
                    "target", "frida-autonomous-engineering",
                    "callbackUrl", "/api/frida/webhook/"
            );

            // Simulación de envío a Frida. En producción reemplazar por URL real.
            String ticketId = "FRIDA-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            ticketStatus.put(ticketId, "QUEUED");

            // En un entorno real con Frida Enterprise, descomentar:
            // ResponseEntity<String> response = restClient.post()
            //         .uri("https://frida.softtek.com/api/v1/agents/receive-package")
            //         .contentType(MediaType.APPLICATION_JSON)
            //         .body(payload)
            //         .retrieve()
            //         .toEntity(String.class);

            return Map.of(
                    "message", "Paquete enviado a Frida Autonomous Engineering",
                    "ticketId", ticketId,
                    "status", "QUEUED"
            );
        } catch (Exception e) {
            throw new RuntimeException("Failed to send package to Frida: " + e.getMessage(), e);
        }
    }

    public Map<String, Object> getStatus(String ticketId) {
        String status = ticketStatus.getOrDefault(ticketId, "UNKNOWN");
        return Map.of(
                "ticketId", ticketId,
                "status", status,
                "result", status.equals("COMPLETED") ? "Package processed by Frida Autonomous Engineering" : null
        );
    }

    public void updateStatus(String ticketId, String status) {
        ticketStatus.put(ticketId, status);
    }
}
