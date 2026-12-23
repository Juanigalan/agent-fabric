package com.softtek.agentic.fabric.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.config.AiProperties;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class TogetherAiProvider extends AbstractAiProvider {

    private final AiProperties properties;
    private final ObjectMapper objectMapper;

    public TogetherAiProvider(AiProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    public String getName() {
        return "together";
    }

    @Override
    public boolean isAvailable() {
        return properties.getTogether() != null && properties.getTogether().getApiKey() != null && !properties.getTogether().getApiKey().isBlank();
    }

    @Override
    public String chat(String systemInstruction, String userPrompt) {
        try {
            Map<String, Object> body = Map.of(
                    "model", properties.getTogether().getModel(),
                    "messages", List.of(
                            Map.of("role", "system", "content", systemInstruction),
                            Map.of("role", "user", "content", userPrompt)
                    ),
                    "temperature", 0.2,
                    "max_tokens", 4096
            );
            String response = restClient.post()
                    .uri(properties.getTogether().getUrl())
                    .header("Authorization", "Bearer " + properties.getTogether().getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(objectMapper.writeValueAsString(body))
                    .retrieve()
                    .body(String.class);
            Map<String, Object> map = objectMapper.readValue(response, Map.class);
            List<Map<String, Object>> choices = (List<Map<String, Object>>) map.get("choices");
            if (choices == null || choices.isEmpty()) {
                throw new RuntimeException("No choices in Together response");
            }
            Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
            return extractJson((String) message.get("content"));
        } catch (Exception e) {
            log.error("Together call failed", e);
            throw new RuntimeException("Together call failed: " + e.getMessage(), e);
        }
    }
}
