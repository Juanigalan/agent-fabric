package com.softtek.agentic.fabric.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.config.AiProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class AiStudioAiProvider extends AbstractAiProvider {

    private final AiProperties properties;
    private final ObjectMapper objectMapper;

    public AiStudioAiProvider(AiProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    public String getName() {
        return "aistudio";
    }

    @Override
    public boolean isAvailable() {
        return properties.getGemini() != null && properties.getGemini().getApiKey() != null
                && !properties.getGemini().getApiKey().isBlank();
    }

    @Override
    public String chat(String systemInstruction, String userPrompt) {
        try {
            String apiKey = properties.getGemini().getApiKey();
            String model = properties.getGemini().getModel();
            String url = String.format("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", model, apiKey);

            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of("parts", List.of(Map.of("text", userPrompt)))),
                    "systemInstruction", Map.of("parts", List.of(Map.of("text", systemInstruction)))
            );

            String response = restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(objectMapper.writeValueAsString(body))
                    .retrieve()
                    .body(String.class);

            return extractTextFromGemini(response);
        } catch (Exception e) {
            log.error("AI Studio call failed", e);
            throw new RuntimeException("AI Studio call failed: " + e.getMessage(), e);
        }
    }

    private String extractTextFromGemini(String response) {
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
            log.warn("Failed to parse Gemini response: {}", e.getMessage());
            return "{}";
        }
    }
}
