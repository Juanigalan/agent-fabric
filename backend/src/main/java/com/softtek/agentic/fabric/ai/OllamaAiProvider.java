package com.softtek.agentic.fabric.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.config.AiProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class OllamaAiProvider extends AbstractAiProvider {

    private final AiProperties properties;
    private final ObjectMapper objectMapper;

    public OllamaAiProvider(AiProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    public String getName() {
        return "ollama";
    }

    @Override
    public boolean isAvailable() {
        return true;
    }

    @Override
    public String chat(String systemInstruction, String userPrompt) {
        try {
            Map<String, Object> body = Map.of(
                    "model", properties.getOllama().getModel(),
                    "messages", List.of(
                            Map.of("role", "system", "content", systemInstruction),
                            Map.of("role", "user", "content", userPrompt)
                    ),
                    "stream", false
            );
            String response = restClient.post()
                    .uri(properties.getOllama().getUrl())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(objectMapper.writeValueAsString(body))
                    .retrieve()
                    .body(String.class);
            Map<String, Object> map = objectMapper.readValue(response, Map.class);
            Map<String, Object> message = (Map<String, Object>) map.get("message");
            return extractJson((String) message.get("content"));
        } catch (Exception e) {
            log.error("Ollama call failed", e);
            throw new RuntimeException("Ollama call failed: " + e.getMessage(), e);
        }
    }
}
