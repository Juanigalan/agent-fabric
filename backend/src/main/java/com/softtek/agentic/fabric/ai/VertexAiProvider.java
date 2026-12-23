package com.softtek.agentic.fabric.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.auth.oauth2.GoogleCredentials;
import com.softtek.agentic.fabric.config.AiProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class VertexAiProvider extends AbstractAiProvider {

    private final AiProperties properties;
    private final ObjectMapper objectMapper;

    public VertexAiProvider(AiProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    public String getName() {
        return "vertex";
    }

    @Override
    public boolean isAvailable() {
        return properties.getGcp() != null
                && properties.getGcp().getProject() != null
                && properties.getGcp().getLocation() != null
                && properties.getGcp().getModel() != null;
    }

    @Override
    public String chat(String systemInstruction, String userPrompt) {
        return callVertex(systemInstruction, userPrompt, null, null);
    }

    @Override
    public String chatWithImage(String systemInstruction, String userPrompt, byte[] imageBytes, String mimeType) {
        return callVertex(systemInstruction, userPrompt, imageBytes, mimeType);
    }

    private String callVertex(String systemInstruction, String userPrompt, byte[] imageBytes, String mimeType) {
        try {
            GoogleCredentials credentials = GoogleCredentials.getApplicationDefault();
            String token = credentials.refreshAccessToken().getTokenValue();

            String project = properties.getGcp().getProject();
            String location = properties.getGcp().getLocation();
            String model = properties.getGcp().getModel();
            String url = String.format(
                    "https://%s-aiplatform.googleapis.com/v1/projects/%s/locations/%s/publishers/google/models/%s:generateContent",
                    location, project, location, model);

            List<Map<String, Object>> parts = new java.util.ArrayList<>();
            parts.add(Map.of("text", userPrompt));
            if (imageBytes != null && mimeType != null) {
                String base64 = java.util.Base64.getEncoder().encodeToString(imageBytes);
                parts.add(Map.of("inlineData", Map.of("mimeType", mimeType, "data", base64)));
            }

            Map<String, Object> body = new java.util.HashMap<>();
            body.put("contents", List.of(Map.of("role", "user", "parts", parts)));
            body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", systemInstruction))));

            String response = restClient.post()
                    .uri(url)
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(objectMapper.writeValueAsString(body))
                    .retrieve()
                    .body(String.class);

            return extractTextFromVertex(response);
        } catch (Exception e) {
            log.error("Vertex AI call failed", e);
            throw new RuntimeException("Vertex AI call failed: " + e.getMessage(), e);
        }
    }

    private String extractTextFromVertex(String response) {
        try {
            Map<String, Object> root = objectMapper.readValue(response, Map.class);
            List<Map<String, Object>> candidates = (List<Map<String, Object>>) root.get("candidates");
            if (candidates == null || candidates.isEmpty()) {
                return "{}";
            }
            Map<String, Object> content = (Map<String, Object>) candidates.get(0).get("content");
            List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
            StringBuilder text = new StringBuilder();
            for (Map<String, Object> part : parts) {
                if (part.get("text") != null) {
                    text.append(part.get("text"));
                }
            }
            return extractJson(text.toString());
        } catch (Exception e) {
            log.warn("Failed to parse Vertex response: {}", e.getMessage());
            return "{}";
        }
    }
}
