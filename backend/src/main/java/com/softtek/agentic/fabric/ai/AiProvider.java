package com.softtek.agentic.fabric.ai;

public interface AiProvider {

    String getName();

    boolean isAvailable();

    String chat(String systemInstruction, String userPrompt);

    default String chatWithImage(String systemInstruction, String userPrompt, byte[] imageBytes, String mimeType) {
        throw new UnsupportedOperationException("Este proveedor no soporta análisis de imágenes");
    }
}
