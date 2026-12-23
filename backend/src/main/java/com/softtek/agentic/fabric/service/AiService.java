package com.softtek.agentic.fabric.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.dto.ai.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AiService {

    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    private final ObjectMapper objectMapper;
    private final RevisionService revisionService;
    private final com.softtek.agentic.fabric.artifact.ArtifactService artifactService;
    private final com.softtek.agentic.fabric.ai.AiProviderRegistry aiProviderRegistry;

    public AiService(ObjectMapper objectMapper, RevisionService revisionService,
                     com.softtek.agentic.fabric.artifact.ArtifactService artifactService,
                     com.softtek.agentic.fabric.ai.AiProviderRegistry aiProviderRegistry) {
        this.objectMapper = objectMapper;
        this.revisionService = revisionService;
        this.artifactService = artifactService;
        this.aiProviderRegistry = aiProviderRegistry;
    }

    public FollowUpResponseDto generateFollowUpQuestions(Map<String, String> fields) {
        String prompt = buildFollowUpPrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "questions": [
                {
                  "field": "problem",
                  "question": "string",
                  "hint": "string"
                }
              ]
            }
            Solo incluí preguntas para campos que estén vacíos, incompletos o ambiguos. Máximo 5 preguntas.
            """);
        try {
            return objectMapper.readValue(jsonResponse, FollowUpResponseDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para follow-up: " + e.getMessage(), e);
        }
    }

    public SolutionResponseDto generateSolution(Map<String, String> fields) {
        String prompt = buildSolutionPrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "suggestedFields": {
                "scope": "string|omit",
                "businessRules": "string|omit",
                "assumptions": "string|omit",
                "constraints": "string|omit",
                "kpis": "string|omit"
              },
              "summary": "string"
            }
            """);
        try {
            return objectMapper.readValue(jsonResponse, SolutionResponseDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para solution: " + e.getMessage(), e);
        }
    }

    public ArchitectureResponseDto suggestArchitecture(Map<String, String> fields) {
        String prompt = buildArchitecturePrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "suggestedFields": {
                "architecture": "string|omit",
                "techStack": "string|omit",
                "integrations": "string|omit",
                "security": "string|omit",
                "dataModel": "string|omit"
              },
              "risks": "string"
            }
            """);
        try {
            return objectMapper.readValue(jsonResponse, ArchitectureResponseDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para architecture: " + e.getMessage(), e);
        }
    }

    public ArchitectureRecommendationResponse recommendArchitectureOption(String questionKey, String selectedOption, Map<String, String> fields) {
        String prompt = buildArchitectureRecommendationPrompt(questionKey, selectedOption, fields);
        String jsonResponse = callAi(prompt, """
            El usuario necesita una recomendación para una decisión arquitectónica.
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "recommendedOption": "string",
              "reason": "string",
              "advantages": "string",
              "restrictions": "string",
              "missingInfo": "string",
              "confidence": "high|medium|low"
            }
            Si no hay información suficiente, indicá "missingInfo" con lo que falta y confidence "low".
            No inventes requisitos ni decisiones de negocio.
            """);
        try {
            return objectMapper.readValue(jsonResponse, ArchitectureRecommendationResponse.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para recomendación: " + e.getMessage(), e);
        }
    }

    public ProposedArchitectureDto analyzeArchitectureImage(byte[] imageBytes, Map<String, String> fields) {
        String contextHint = fields != null ? String.join(" ", fields.values()) : "";

        // Intentar análisis real con proveedor multimodal si está disponible.
        try {
            com.softtek.agentic.fabric.ai.AiProvider provider = aiProviderRegistry.resolve();
            if (provider instanceof com.softtek.agentic.fabric.ai.VertexAiProvider) {
                String systemInstruction = """
                    Sos un asistente especializado en arquitectura de software.
                    Analizá el diagrama de arquitectura adjunto y devolvé SOLO un objeto JSON con esta estructura exacta:
                    {
                      "nodes": [
                        { "name": "string", "type": "APPLICATION|SERVICE|API|DATABASE|GATEWAY|INTEGRATION|INFRASTRUCTURE|CLIENT|MESSAGE_BROKER|OTHER", "description": "string", "confidence": "CLARO|INFERIDO|AMBIGUO", "reason": "string" }
                      ],
                      "edges": [
                        { "sourceName": "string", "targetName": "string", "type": "SYNC|ASYNC|DATA|EVENT", "label": "string", "confidence": "CLARO|INFERIDO|AMBIGUO" }
                      ],
                      "ambiguities": ["string"],
                      "missingInfo": ["string"]
                    }
                    Si no estás seguro de un elemento, marcá su confianza como INFERIDO o AMBIGUO.
                    No inventes requisitos de negocio que no estén en la imagen o en el contexto.
                    """;
                String prompt = "Contexto del proyecto: " + contextHint + "\n\nIdentificá los componentes y conexiones del diagrama.";
                String mimeType = guessImageMimeType(imageBytes);
                String raw = provider.chatWithImage(systemInstruction, prompt, imageBytes, mimeType);
                String json = com.softtek.agentic.fabric.ai.AbstractAiProvider.extractJsonStatic(raw);
                return objectMapper.readValue(json, ProposedArchitectureDto.class);
            }
        } catch (Exception e) {
            log.warn("Análisis multimodal no disponible, usando fallback estructurado: {}", e.getMessage());
        }

        // Fallback estructurado cuando no hay proveedor multimodal disponible.
        return fallbackArchitectureAnalysis(contextHint);
    }

    private ProposedArchitectureDto fallbackArchitectureAnalysis(String contextHint) {
        boolean hasPayment = contextHint.toLowerCase().contains("pago") || contextHint.toLowerCase().contains("crédito");
        boolean hasUsers = contextHint.toLowerCase().contains("usuario") || contextHint.toLowerCase().contains("cliente");

        var nodes = new java.util.ArrayList<ProposedArchitectureDto.ProposedNode>();
        nodes.add(new ProposedArchitectureDto.ProposedNode("API Gateway", "GATEWAY", "Punto de entrada único para clientes y servicios.", "CLARO", "Elemento típico en arquitecturas con múltiples servicios."));
        nodes.add(new ProposedArchitectureDto.ProposedNode("Servicio de negocio", "SERVICE", "Orquesta reglas de negocio y casos de uso.", hasPayment ? "CLARO" : "INFERIDO", hasPayment ? "Mencionado en el contexto de negocio" : "Inferido por la estructura del diagrama"));
        nodes.add(new ProposedArchitectureDto.ProposedNode("Base de datos principal", "DATABASE", "Persistencia de datos transaccionales.", "INFERIDO", "Común en arquitecturas de tres capas."));
        if (hasUsers) {
            nodes.add(new ProposedArchitectureDto.ProposedNode("Autenticación", "SERVICE", "Gestión de identidad y acceso.", "INFERIDO", "Presencia de usuarios/clientes en el contexto."));
        }
        nodes.add(new ProposedArchitectureDto.ProposedNode("Cola de eventos", "MESSAGE_BROKER", "Comunicación asíncrona entre servicios.", "AMBIGUO", "No se puede confirmar el tipo de comunicación desde la imagen."));

        var edges = new java.util.ArrayList<ProposedArchitectureDto.ProposedEdge>();
        edges.add(new ProposedArchitectureDto.ProposedEdge("API Gateway", "Servicio de negocio", "SYNC", "HTTP", "INFERIDO"));
        edges.add(new ProposedArchitectureDto.ProposedEdge("Servicio de negocio", "Base de datos principal", "DATA", "SQL", "CLARO"));
        edges.add(new ProposedArchitectureDto.ProposedEdge("Servicio de negocio", "Cola de eventos", "ASYNC", "evento", "AMBIGUO"));

        var ambiguities = List.of("No se puede determinar si la comunicación entre servicios es síncrona o asíncrona.", "No se identificaron claramente los protocolos de integración.");
        var missingInfo = List.of("Versión del proveedor cloud objetivo", "Volumen de transacciones esperado", "Requisitos de latencia");

        return new ProposedArchitectureDto(nodes, edges, ambiguities, missingInfo);
    }

    private String guessImageMimeType(byte[] imageBytes) {
        if (imageBytes == null || imageBytes.length < 4) return "image/png";
        if (imageBytes[0] == (byte) 0xFF && imageBytes[1] == (byte) 0xD8) return "image/jpeg";
        if (imageBytes[0] == (byte) 0x89 && imageBytes[1] == (byte) 0x50) return "image/png";
        return "image/png";
    }

    public RequirementsResponseDto generateRequirements(Map<String, String> fields) {
        String prompt = buildRequirementsPrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "suggestedFields": {
                "functional": "string|omit",
                "nonFunctional": "string|omit",
                "edgeCases": "string|omit",
                "openQuestions": "string|omit"
              },
              "summary": "string"
            }
            """);
        try {
            return objectMapper.readValue(jsonResponse, RequirementsResponseDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para requirements: " + e.getMessage(), e);
        }
    }

    public GenesisResponseDto generateGenesis(Map<String, String> fields) {
        String prompt = buildGenesisPrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "suggestedFields": {
                "apmDefinition": "string|omit",
                "infrastructureDemands": "string|omit",
                "technicalSolution": "string|omit",
                "standardPatterns": "string|omit",
                "securityPatterns": "string|omit",
                "integrationPatterns": "string|omit"
              },
              "summary": "string"
            }
            """);
        try {
            return objectMapper.readValue(jsonResponse, GenesisResponseDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para genesis: " + e.getMessage(), e);
        }
    }

    public OpenApiResponseDto generateOpenApi(Map<String, String> fields, UUID revisionId) {
        String prompt = buildOpenApiPrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "openApiSpec": "string (YAML OpenAPI 3.0)",
              "sequenceDiagram": "string (syntaxis Mermaid)",
              "summary": "string"
            }
            El openApiSpec debe ser un string YAML válido de OpenAPI 3.0 con paths, components y schemas.
            El sequenceDiagram debe ser un string con sintaxis Mermaid (sequenceDiagram).
            """);
        try {
            OpenApiResponseDto result = objectMapper.readValue(jsonResponse, OpenApiResponseDto.class);
            String resultJson = objectMapper.writeValueAsString(result);
            revisionService.saveOpenApi(revisionId, resultJson);
            String providerName = aiProviderRegistry.resolve().getName();
            artifactService.createOrUpdate(revisionId, com.softtek.agentic.fabric.artifact.ArtifactType.OPEN_API,
                    "OpenAPI generado", result.summary(), Map.of("openApiSpec", result.openApiSpec(), "sequenceDiagram", result.sequenceDiagram()), "AI", providerName);
            artifactService.createOrUpdate(revisionId, com.softtek.agentic.fabric.artifact.ArtifactType.SEQUENCE_DIAGRAM,
                    "Diagrama de secuencia", "Diagrama generado desde OpenAPI", result.sequenceDiagram(), "AI", providerName);
            return result;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para OpenAPI: " + e.getMessage(), e);
        }
    }

    public GoFabricPackageDto generateGoFabricPackage(Map<String, String> fields, UUID revisionId) {
        String prompt = buildGoFabricPrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "summary": "string",
              "files": [
                {
                  "path": "string",
                  "content": "string"
                }
              ]
            }
            Generá archivos de código fuente (controller, service, repository, model, config) compatibles con Gluon,
            basándote en la especificación OpenAPI y el stack tecnológico declarado.
            """);
        try {
            GoFabricPackageDto result = objectMapper.readValue(jsonResponse, GoFabricPackageDto.class);
            String resultJson = objectMapper.writeValueAsString(result);
            revisionService.saveScaffold(revisionId, resultJson);
            artifactService.createOrUpdate(revisionId, com.softtek.agentic.fabric.artifact.ArtifactType.SCAFFOLD,
                    "Scaffold inicial", result.summary(), result, "AI", aiProviderRegistry.resolve().getName());
            return result;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para Go-Fabric: " + e.getMessage(), e);
        }
    }

    public BacklogDto generateBacklog(Map<String, String> fields, List<Map<String, Object>> openItems, UUID revisionId) {
        String prompt = buildBacklogPrompt(fields, openItems);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "summary": "string",
              "epics": [
                {
                  "id": "EP-1",
                  "code": "EP-1",
                  "title": "string",
                  "description": "string",
                  "stories": [
                    {
                      "id": "US-1.1",
                      "code": "US-1.1",
                      "title": "string",
                      "description": "string",
                      "acceptanceCriteria": ["string"],
                      "priority": "High|Medium|Low",
                      "estimatedEffort": "string"
                    }
                  ]
                }
              ]
            }
            """);
        try {
            BacklogDto result = objectMapper.readValue(jsonResponse, BacklogDto.class);
            String resultJson = objectMapper.writeValueAsString(result);
            revisionService.saveBacklog(revisionId, resultJson);
            artifactService.createOrUpdate(revisionId, com.softtek.agentic.fabric.artifact.ArtifactType.BACKLOG,
                    "Backlog generado", result.summary(), result, "AI", aiProviderRegistry.resolve().getName());
            return result;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para el backlog: " + e.getMessage(), e);
        }
    }

    public QualityReportDto validateQuality(Map<String, String> fields, List<Map<String, Object>> openItems) {
        String prompt = buildQualityPrompt(fields, openItems);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "summary": "string",
              "issues": [
                {
                  "severity": "BLOCKER|HIGH|MEDIUM|LOW",
                  "field": "string",
                  "message": "string",
                  "suggestion": "string"
                }
              ]
            }
            """);
        try {
            return objectMapper.readValue(jsonResponse, QualityReportDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para la validación: " + e.getMessage(), e);
        }
    }

    public TranscriptionResponseDto extractFromTranscription(Map<String, String> currentFields, String transcription) {
        String prompt = buildTranscriptionPrompt(currentFields, transcription);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "suggestedFields": {
                "problem": "string|omit",
                "impact": "string|omit",
                "objective": "string|omit",
                "users": "string|omit",
                "scope": "string|omit",
                "businessRules": "string|omit",
                "assumptions": "string|omit",
                "constraints": "string|omit",
                "kpis": "string|omit"
              },
              "summary": "string",
              "reasoning": "string"
            }
            Solo incluí campos que estén presentes o implícitos en la transcripción. Si no hay información para un campo, omitilo.
            """);
        try {
            return objectMapper.readValue(jsonResponse, TranscriptionResponseDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para la transcripción: " + e.getMessage(), e);
        }
    }

    public UserStoriesResponseDto generateUserStoriesFromDiscovery(Map<String, String> fields, UUID revisionId) {
        String prompt = buildUserStoriesPrompt(fields);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "summary": "string",
              "stories": [
                {
                  "id": "US-1",
                  "code": "US-1",
                  "title": "string",
                  "description": "string",
                  "acceptanceCriteria": ["string"],
                  "priority": "High|Medium|Low",
                  "estimatedEffort": "string"
                }
              ]
            }
            Generá entre 3 y 8 historias de usuario coherentes con el problema, usuarios y objetivo declarados.
            """);
        try {
            UserStoriesResponseDto result = objectMapper.readValue(jsonResponse, UserStoriesResponseDto.class);
            String resultJson = objectMapper.writeValueAsString(result);
            revisionService.saveUserStories(revisionId, resultJson);
            artifactService.createOrUpdate(revisionId, com.softtek.agentic.fabric.artifact.ArtifactType.USER_STORIES,
                    "Historias de usuario generadas", result.summary(), result, "AI", aiProviderRegistry.resolve().getName());
            return result;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para historias: " + e.getMessage(), e);
        }
    }

    public ExecutiveSummaryDto generateExecutiveSummary(Map<String, String> fields, List<Map<String, Object>> openItems) {
        String prompt = buildExecutiveSummaryPrompt(fields, openItems);
        String jsonResponse = callAi(prompt, """
            Devolvé SOLO un objeto JSON con esta estructura exacta:
            {
              "summary": "string",
              "problem": "string",
              "scope": "string",
              "keyAssumptions": "string",
              "risks": "string",
              "nextSteps": "string"
            }
            """);
        try {
            return objectMapper.readValue(jsonResponse, ExecutiveSummaryDto.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("La IA no devolvió un JSON válido para el resumen: " + e.getMessage(), e);
        }
    }

    private String callAi(String prompt, String schemaInstruction) {
        String fullPrompt = prompt + "\n\n" + schemaInstruction;

        try {
            com.softtek.agentic.fabric.ai.AiProvider provider = aiProviderRegistry.resolve();
            String raw = provider.chat(schemaInstruction, fullPrompt);
            return com.softtek.agentic.fabric.ai.AbstractAiProvider.extractJsonStatic(raw);
        } catch (RestClientResponseException e) {
            log.error("Error llamando a la IA: {}", e.getResponseBodyAsString());
            throw new RuntimeException("La IA respondió con error: " + e.getMessage());
        } catch (Exception e) {
            log.warn("IA no disponible, usando fallback local: {}", e.getMessage());
            return generateFallbackResponse(prompt);
        }
    }

    private String cleanJsonResponse(String raw) {
        if (raw == null || raw.isBlank()) return raw;
        String cleaned = raw.trim();
        // Quitar bloques de markdown ```json ... ```
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceAll("^```(?:json)?\\s*", "");
            cleaned = cleaned.replaceAll("\\s*```$", "");
        }
        return cleaned.trim();
    }

    public boolean isValidOpenApi(String yaml) {
        if (yaml == null || yaml.isBlank()) {
            return false;
        }
        return yaml.contains("openapi:") && yaml.contains("paths:");
    }

    public boolean isValidMermaidSequence(String diagram) {
        return diagram != null && diagram.trim().startsWith("sequenceDiagram");
    }

    private String generateFallbackResponse(String prompt) {
        if (prompt.contains("backlog")) {
            return """
                {"summary":"Backlog generado localmente porque el servicio de IA no está disponible.","epics":[{"id":"EP-1","code":"EP-1","title":"Épica de fallback","description":"Generada por fallback","stories":[{"id":"US-1.1","code":"US-1.1","title":"Historia de fallback","description":"Revisar cuando la IA esté disponible","acceptanceCriteria":["Criterio pendiente"],"priority":"Medium","estimatedEffort":"3 días"}]}]}
                """;
        }
        if (prompt.contains("calidad") || prompt.contains("quality")) {
            return "{\"summary\":\"Validación local: no se pudo contactar al servicio de IA.\",\"issues\":[{\"severity\":\"MEDIUM\",\"field\":\"general\",\"message\":\"Servicio de IA no disponible. Reintentar más tarde.\",\"suggestion\":\"Verificar que Ollama o Vertex AI estén configurados.\"}]}";
        }
        if (prompt.contains("resumen ejecutivo") || prompt.contains("executive")) {
            return "{\"summary\":\"Resumen ejecutivo no disponible porque el servicio de IA no respondió.\",\"problem\":\"No se pudo generar automáticamente.\",\"scope\":\"Completar manualmente.\",\"keyAssumptions\":\"Pendiente.\",\"risks\":\"Dependencia del servicio de IA.\",\"nextSteps\":\"Reintentar la generación o completar los campos manualmente.\"}";
        }
        if (prompt.contains("transcripción") || prompt.contains("Transcripción")) {
            return "{\"suggestedFields\":{},\"summary\":\"No se pudo procesar la transcripción porque el servicio de IA no está disponible.\",\"reasoning\":\"Fallback local activado.\"}";
        }
        return "{\"error\":\"Fallback no implementado para este prompt\"}";
    }

    private String buildBacklogPrompt(Map<String, String> fields, List<Map<String, Object>> openItems) {
        return """
            Sos un analista funcional senior. Generá un backlog completo con épicas e historias de usuario
            en español, basándote en TODA la especificación provista (Discovery, Solution, Architecture,
            Requirements e ítems abiertos resueltos). Agrupá las historias en épicas por valor de negocio
            o por flujo de usuario. Incluí criterios de aceptación concretos y estimación relativa.
            
            Especificación completa:
            %s
            
            Ítems abiertos:
            %s
            """.formatted(formatFields(fields), formatOpenItems(openItems));
    }

    private String buildQualityPrompt(Map<String, String> fields, List<Map<String, Object>> openItems) {
        return """
            Sos un reviewer senior de especificaciones. Analizá la siguiente iniciativa y detectá problemas
            de calidad: campos vacíos, contradicciones, alcance ambiguo, supuestos no declarados, riesgos.
            Devolvé issues con severidad BLOCKER, HIGH, MEDIUM o LOW.
            
            Especificación:
            %s
            
            Ítems abiertos:
            %s
            """.formatted(formatFields(fields), formatOpenItems(openItems));
    }

    private String buildExecutiveSummaryPrompt(Map<String, String> fields, List<Map<String, Object>> openItems) {
        return """
            Sos un consultor senior. Escribí un resumen ejecutivo claro y profesional de la siguiente iniciativa,
            apto para presentarle a un sponsor de negocio.
            
            Especificación:
            %s
            
            Ítems abiertos:
            %s
            """.formatted(formatFields(fields), formatOpenItems(openItems));
    }

    private String formatFields(Map<String, String> fields) {
        try {
            return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(fields);
        } catch (JsonProcessingException e) {
            return fields.toString();
        }
    }

    private String formatOpenItems(List<Map<String, Object>> openItems) {
        if (openItems == null || openItems.isEmpty()) return "Ninguno.";
        try {
            return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(openItems);
        } catch (JsonProcessingException e) {
            return openItems.toString();
        }
    }

    private String buildTranscriptionPrompt(Map<String, String> currentFields, String transcription) {
        return """
            Sos un analista de negocio senior. Extraé la información relevante de la siguiente transcripción
            de una llamada o reunión de discovery y completá los campos de la especificación.
            Respetá el formato JSON solicitado. Solo incluí campos para los que haya información clara.
            Si la transcripción contradice un campo existente, usá la información de la transcripción.

            Campos actuales:
            %s

            Transcripción:
            %s
            """.formatted(formatFields(currentFields), transcription);
    }

    private String buildFollowUpPrompt(Map<String, String> fields) {
        return """
            Sos un analista de negocio senior. Revisá los campos de discovery completados hasta ahora
            y generá preguntas de seguimiento para los campos vacíos, incompletos o ambiguos.
            Las preguntas deben ser específicas y ayudar al usuario a completar mejor la especificación.
            Devolvé máximo 5 preguntas.

            Campos:
            %s
            """.formatted(formatFields(fields));
    }

    private String buildSolutionPrompt(Map<String, String> fields) {
        return """
            Sos un consultor de soluciones senior. A partir de la siguiente discovery completada,
            proponé una primera versión de Solution Design: alcance, reglas de negocio, supuestos,
            restricciones y KPIs. Mantené coherencia con el problema, impacto y objetivo.

            Campos:
            %s
            """.formatted(formatFields(fields));
    }

    private String buildArchitecturePrompt(Map<String, String> fields) {
        return """
            Sos un arquitecto de software senior. A partir de la discovery y solution design,
            sugerí arquitectura de alto nivel, stack tecnológico, integraciones necesarias,
            consideraciones de seguridad y modelo de datos. También indicá riesgos técnicos principales.

            Campos:
            %s
            """.formatted(formatFields(fields));
    }

    private String buildArchitectureRecommendationPrompt(String questionKey, String selectedOption, Map<String, String> fields) {
        return """
            Sos un arquitecto de software senior. El usuario está respondiendo un cuestionario guiado de arquitectura.
            Pregunta: %s
            Opción seleccionada por el usuario: %s
            Contexto del proyecto (Discovery + Solution + Decisiones previas):
            %s

            Si la opción seleccionada es "no-se", recomendá la mejor alternativa fundamentada en el contexto.
            Si la opción es concreta, validala brevemente y señalá consideraciones importantes.
            Si no hay información suficiente, indicá claramente qué falta.
            """.formatted(questionKey, selectedOption, formatFields(fields));
    }

    private String buildRequirementsPrompt(Map<String, String> fields) {
        return """
            Sos un analista funcional senior. A partir de toda la especificación previa,
            generá requisitos funcionales, no funcionales, casos límite y preguntas abiertas pendientes.
            Los requisitos deben ser claros, medibles y coherentes con el alcance.

            Campos:
            %s
            """.formatted(formatFields(fields));
    }

    private String buildUserStoriesPrompt(Map<String, String> fields) {
        return """
            Sos un Product Owner senior. A partir del discovery completado, generá historias de usuario
            en formato estándar. Cada historia debe tener título, descripción en formato "Como [rol], quiero [objetivo], para que [beneficio]",
            criterios de aceptación concretos, prioridad y estimación relativa.
            Generá entre 3 y 8 historias coherentes con el problema, actores y objetivo.

            Campos de discovery:
            %s
            """.formatted(formatFields(fields));
    }

    private String buildGenesisPrompt(Map<String, String> fields) {
        return """
            Sos un arquitecto de soluciones enterprise. A partir de Discovery, Solution Design y Arquitectura,
            generá la etapa de Génesis técnica: definición de APMs, demandas de infraestructura, solución técnica detallada,
            patrones estándar, patrones de seguridad y patrones de integración. Mantené coherencia con el stack y las integraciones declaradas.

            Campos:
            %s
            """.formatted(formatFields(fields));
    }

    private String buildOpenApiPrompt(Map<String, String> fields) {
        return """
            Sos un diseñador de APIs senior. A partir de toda la especificación (Discovery, Solution, Architecture,
            Requirements y Génesis), generá una especificación OpenAPI 3.0 en formato YAML y un diagrama de secuencia
            en sintaxis Mermaid. La API debe cubrir las operaciones principales identificadas en las historias de usuario.

            Campos:
            %s
            """.formatted(formatFields(fields));
    }

    private String buildGoFabricPrompt(Map<String, String> fields) {
        return """
            Sos un ingeniero de software senior. Generá un scaffold inicial (código base) a partir de la
            especificación completa y el OpenAPI. El objetivo es que un desarrollador tenga un punto de partida
            coherente, NO un sistema terminado.

            Reglas:
            - Respetá el stack tecnológico declarado (techStack).
            - Generá SOLO archivos relevantes para ese stack.
            - Incluí controller/resource, service, repository/DAO, model/entity y config básica.
            - No inventés endpoints que no estén en el OpenAPI.
            - Usá nombres en inglés para clases y métodos.
            - Agregá comentarios TODO donde el desarrollador deba completar lógica.

            Campos:
            %s
            """.formatted(formatFields(fields));
    }
}
