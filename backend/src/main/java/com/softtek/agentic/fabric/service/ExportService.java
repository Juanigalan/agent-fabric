package com.softtek.agentic.fabric.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.softtek.agentic.fabric.dto.ai.BacklogDto;
import com.softtek.agentic.fabric.dto.ai.GoFabricPackageDto;
import com.softtek.agentic.fabric.dto.ai.QualityReportDto;
import com.softtek.agentic.fabric.entity.*;
import com.softtek.agentic.fabric.repository.*;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

@Service
public class ExportService {

    private final ObjectMapper objectMapper;
    private final RevisionService revisionService;
    private final InitiativeService initiativeService;
    private final ApprovalService approvalService;
    private final AiService aiService;
    private final DecisionLogRepository decisionLogRepository;
    private final TraceLinkRepository traceLinkRepository;
    private final GenesisDesignRepository genesisDesignRepository;
    private final BusinessModelCanvasRepository businessModelCanvasRepository;
    private final RequirementCatalogRepository requirementCatalogRepository;
    private final ArchitectureDiagramRepository architectureDiagramRepository;

    public ExportService(ObjectMapper objectMapper,
                         RevisionService revisionService,
                         InitiativeService initiativeService,
                         ApprovalService approvalService,
                         AiService aiService,
                         com.softtek.agentic.fabric.repository.DecisionLogRepository decisionLogRepository,
                         com.softtek.agentic.fabric.repository.TraceLinkRepository traceLinkRepository,
                         com.softtek.agentic.fabric.repository.GenesisDesignRepository genesisDesignRepository,
                         com.softtek.agentic.fabric.repository.BusinessModelCanvasRepository businessModelCanvasRepository,
                         com.softtek.agentic.fabric.repository.RequirementCatalogRepository requirementCatalogRepository,
                         com.softtek.agentic.fabric.repository.ArchitectureDiagramRepository architectureDiagramRepository) {
        this.objectMapper = objectMapper.copy();
        this.objectMapper.enable(SerializationFeature.INDENT_OUTPUT);
        this.revisionService = revisionService;
        this.initiativeService = initiativeService;
        this.approvalService = approvalService;
        this.aiService = aiService;
        this.decisionLogRepository = decisionLogRepository;
        this.traceLinkRepository = traceLinkRepository;
        this.genesisDesignRepository = genesisDesignRepository;
        this.businessModelCanvasRepository = businessModelCanvasRepository;
        this.requirementCatalogRepository = requirementCatalogRepository;
        this.architectureDiagramRepository = architectureDiagramRepository;
    }

    public byte[] exportPackage(java.util.UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Initiative initiative = revision.getInitiative();
        Project project = initiative.getProject();

        Map<String, Object> context = Map.of(
                "project", project,
                "initiative", initiative,
                "revision", revision
        );

        Map<String, String> packageFiles;
        try {
            packageFiles = buildFiles(revision, initiative, project);
        } catch (Exception e) {
            throw new RuntimeException("Failed to build export package", e);
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {
            for (Map.Entry<String, String> entry : packageFiles.entrySet()) {
                ZipEntry zipEntry = new ZipEntry("ai-development-package/" + entry.getKey());
                zos.putNextEntry(zipEntry);
                zos.write(entry.getValue().getBytes(StandardCharsets.UTF_8));
                zos.closeEntry();
            }
        } catch (IOException e) {
            throw new RuntimeException("Failed to create ZIP", e);
        }

        return baos.toByteArray();
    }

    public Map<String, String> previewPackage(java.util.UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Initiative initiative = revision.getInitiative();
        Project project = initiative.getProject();
        return buildFiles(revision, initiative, project);
    }

    private Map<String, String> buildFiles(Revision revision, Initiative initiative, Project project) {
        Map<String, String> files = new java.util.HashMap<>();
        files.put("README.md", buildReadme(initiative, project, revision));
        files.put("SPEC.md", buildSpec(revision, initiative, project));
        files.put("canonical-spec.json", buildCanonicalSpec(revision, initiative, project));
        files.put("executive-summary.md", buildExecutiveSummary(revision));
        files.put("backlog.json", buildBacklog(revision));
        files.put("quality-report.md", buildQualityReport(revision));
        files.put("openapi.yaml", buildOpenApi(revision));
        files.put("decisions.md", buildDecisions(revision));
        files.put("traceability.json", buildTraceability(revision));
        files.put("genesis-design.json", buildGenesisDesign(revision));
        files.put("business-model-canvas.md", buildBusinessModelCanvas(revision));
        files.put("requirements.json", buildRequirements(revision));
        files.put("architecture-diagram.json", buildArchitectureDiagram(revision));
        files.put("scaffold/README.md", "# Scaffold inicial\n\nCódigo base generado por IA. Revisar y completar antes de usar en producción.\n");

        Map<String, String> scaffold = buildScaffold(revision);
        for (Map.Entry<String, String> entry : scaffold.entrySet()) {
            files.put("scaffold/" + entry.getKey(), entry.getValue());
        }
        return files;
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }

    private String buildDecisions(Revision revision) {
        var decisions = decisionLogRepository.findByRevisionId(revision.getId());
        StringBuilder sb = new StringBuilder("# Decision Log\n\n");
        if (decisions.isEmpty()) {
            sb.append("No hay decisiones registradas.\n");
            return sb.toString();
        }
        for (var d : decisions) {
            sb.append("## ").append(d.getDecisionCode()).append(" · ").append(d.getTitle()).append("\n\n");
            sb.append("- **Estado:** ").append(d.getStatus()).append("\n");
            sb.append("- **Bloqueante:** ").append(d.getBlocking() ? "Sí" : "No").append("\n");
            sb.append("- **Origen:** ").append(d.getSource()).append(d.getSourceId() != null ? " (" + d.getSourceId() + ")" : "").append("\n");
            if (d.getOwner() != null) sb.append("- **Responsable:** ").append(d.getOwner()).append("\n");
            if (d.getDetail() != null) sb.append("- **Detalle:** ").append(d.getDetail()).append("\n");
            sb.append("\n");
        }
        return sb.toString();
    }

    private String buildTraceability(Revision revision) {
        var links = traceLinkRepository.findByRevisionId(revision.getId());
        return toJson(links);
    }

    private String buildGenesisDesign(Revision revision) {
        return genesisDesignRepository.findByRevisionId(revision.getId())
                .map(this::toJson)
                .orElse("{}");
    }

    private String buildBusinessModelCanvas(Revision revision) {
        var canvas = businessModelCanvasRepository.findByRevisionId(revision.getId()).orElse(null);
        if (canvas == null) return "# Business Model Canvas\n\nSin completar.\n";
        StringBuilder sb = new StringBuilder("# Business Model Canvas\n\n");
        sb.append("## Segmentos de clientes\n\n").append(nullToEmpty(canvas.getCustomerSegments())).append("\n\n");
        sb.append("## Propuesta de valor\n\n").append(nullToEmpty(canvas.getValuePropositions())).append("\n\n");
        sb.append("## Canales\n\n").append(nullToEmpty(canvas.getChannels())).append("\n\n");
        sb.append("## Relaciones con clientes\n\n").append(nullToEmpty(canvas.getCustomerRelationships())).append("\n\n");
        sb.append("## Flujos de ingreso\n\n").append(nullToEmpty(canvas.getRevenueStreams())).append("\n\n");
        sb.append("## Recursos clave\n\n").append(nullToEmpty(canvas.getKeyResources())).append("\n\n");
        sb.append("## Actividades clave\n\n").append(nullToEmpty(canvas.getKeyActivities())).append("\n\n");
        sb.append("## Alianzas clave\n\n").append(nullToEmpty(canvas.getKeyPartnerships())).append("\n\n");
        sb.append("## Estructura de costos\n\n").append(nullToEmpty(canvas.getCostStructure())).append("\n\n");
        return sb.toString();
    }

    private String nullToEmpty(String value) {
        return value == null || value.isBlank() ? "_Sin completar_" : value;
    }

    private String buildRequirements(Revision revision) {
        return requirementCatalogRepository.findByRevisionId(revision.getId())
                .map(this::toJson)
                .orElse("{}");
    }

    private String buildArchitectureDiagram(Revision revision) {
        return architectureDiagramRepository.findTopByRevisionIdOrderByVersionDesc(revision.getId())
                .map(d -> {
                    try {
                        return objectMapper.writeValueAsString(Map.of("nodes", d.getNodes(), "edges", d.getEdges(), "version", d.getVersion()));
                    } catch (JsonProcessingException e) {
                        return "{}";
                    }
                })
                .orElse("{}");
    }

    private String buildReadme(Initiative initiative, Project project, Revision revision) {
        StringBuilder sb = new StringBuilder();
        sb.append("# ").append(initiative.getTitle()).append("\n\n");
        sb.append("**Código:** ").append(initiative.getCode()).append("\n");
        sb.append("**Proyecto:** ").append(project.getName()).append("\n");
        sb.append("**Revisión:** ").append(revision.getRevisionNumber()).append("\n");
        sb.append("**Estado:** ").append(initiative.getStatus()).append("\n");
        sb.append("**Exportado:** ").append(Instant.now()).append("\n\n");
        sb.append("## Contenido\n\n");
        sb.append("- `SPEC.md`: especificación legible en Markdown.\n");
        sb.append("- `canonical-spec.json`: especificación completa en JSON.\n");
        sb.append("- `executive-summary.md`: resumen ejecutivo para sponsors.\n");
        sb.append("- `backlog.json`: épicas e historias de usuario generadas por IA.\n");
        sb.append("- `openapi.yaml`: contrato OpenAPI 3.0 generado desde la especificación.\n");
        sb.append("- `quality-report.md`: validación de calidad de la especificación.\n");
        sb.append("- `scaffold/`: código base inicial generado por IA (NO es producción).\n\n");
        sb.append("## Uso\n\n");
        sb.append("Este paquete fue generado por Agentic Fabric. El scaffold es un punto de partida; requiere revisión y desarrollo manual antes de producción.\n");
        return sb.toString();
    }

    private String buildSpec(Revision revision, Initiative initiative, Project project) {
        StringBuilder sb = new StringBuilder();
        sb.append("# ").append(initiative.getTitle()).append("\n\n");
        sb.append("**Código:** ").append(initiative.getCode()).append("\n");
        sb.append("**Proyecto:** ").append(project.getName()).append("\n");
        sb.append("**Revisión:** ").append(revision.getRevisionNumber()).append("\n\n");
        sb.append("## Especificación\n\n");

        Map<String, String> fields;
        try {
            fields = objectMapper.readValue(revision.getFields(), Map.class);
        } catch (JsonProcessingException e) {
            fields = Map.of();
        }

        List<String> fieldOrder = List.of(
                "problem", "impact", "objective", "users", "volume", "currentProcess",
                "scope", "businessRules", "assumptions", "constraints", "kpis",
                "architecture", "techStack", "integrations", "security", "dataModel",
                "apmDefinition", "infrastructureDemands", "technicalSolution", "standardPatterns", "securityPatterns", "integrationPatterns",
                "functional", "nonFunctional", "edgeCases", "openQuestions"
        );
        for (String key : fieldOrder) {
            String value = fields.get(key);
            if (value != null && !value.isBlank()) {
                sb.append("### ").append(key).append("\n\n").append(value).append("\n\n");
            }
        }
        return sb.toString();
    }

    private String buildCanonicalSpec(Revision revision, Initiative initiative, Project project) {
        try {
            return objectMapper.writeValueAsString(Map.of(
                    "project", Map.of("id", project.getId(), "name", project.getName()),
                    "initiative", Map.of("id", initiative.getId(), "code", initiative.getCode(), "title", initiative.getTitle(), "status", initiative.getStatus()),
                    "revision", Map.of("id", revision.getId(), "number", revision.getRevisionNumber(), "state", revision.getState()),
                    "fields", objectMapper.readTree(revision.getFields()),
                    "openItems", objectMapper.readTree(revision.getOpenItems()),
                    "approvals", objectMapper.readTree(revision.getApprovals())
            ));
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to build canonical spec", e);
        }
    }

    private String buildExecutiveSummary(Revision revision) {
        try {
            var inputs = parseRevision(revision);
            var summary = aiService.generateExecutiveSummary(inputs.fields(), inputs.openItems());
            StringBuilder sb = new StringBuilder();
            sb.append("# Resumen Ejecutivo\n\n");
            sb.append(summary.summary()).append("\n\n");
            sb.append("## Problema\n\n").append(summary.problem()).append("\n\n");
            sb.append("## Alcance\n\n").append(summary.scope()).append("\n\n");
            sb.append("## Supuestos clave\n\n").append(summary.keyAssumptions()).append("\n\n");
            sb.append("## Riesgos\n\n").append(summary.risks()).append("\n\n");
            sb.append("## Próximos pasos\n\n").append(summary.nextSteps()).append("\n");
            return sb.toString();
        } catch (Exception e) {
            return "# Resumen Ejecutivo\n\nNo se pudo generar el resumen ejecutivo: " + e.getMessage() + "\n";
        }
    }

    private String buildBacklog(Revision revision) {
        if (revision.getGeneratedBacklog() != null && !revision.getGeneratedBacklog().isBlank() && !"{}".equals(revision.getGeneratedBacklog())) {
            return revision.getGeneratedBacklog();
        }
        try {
            var inputs = parseRevision(revision);
            BacklogDto backlog = aiService.generateBacklog(inputs.fields(), inputs.openItems(), revision.getId());
            return objectMapper.writeValueAsString(backlog);
        } catch (Exception e) {
            try {
                return objectMapper.writeValueAsString(Map.of("error", e.getMessage()));
            } catch (JsonProcessingException ex) {
                return "{}";
            }
        }
    }

    private String buildOpenApi(Revision revision) {
        if (revision.getGeneratedOpenApi() != null && !revision.getGeneratedOpenApi().isBlank() && !"{}".equals(revision.getGeneratedOpenApi())) {
            try {
                return objectMapper.readTree(revision.getGeneratedOpenApi()).path("openApiSpec").asText("");
            } catch (Exception ignored) {
            }
        }
        try {
            var inputs = parseRevision(revision);
            var response = aiService.generateOpenApi(inputs.fields(), revision.getId());
            return response.openApiSpec();
        } catch (Exception e) {
            return "# OpenAPI\n\nNo se pudo generar OpenAPI: " + e.getMessage() + "\n";
        }
    }

    private Map<String, String> buildScaffold(Revision revision) {
        if (revision.getGeneratedScaffold() != null && !revision.getGeneratedScaffold().isBlank() && !"{}".equals(revision.getGeneratedScaffold())) {
            try {
                GoFabricPackageDto pkg = objectMapper.readValue(revision.getGeneratedScaffold(), GoFabricPackageDto.class);
                Map<String, String> files = new java.util.HashMap<>();
                for (var file : pkg.files()) {
                    files.put(file.path(), file.content());
                }
                return files;
            } catch (Exception ignored) {
            }
        }
        try {
            var inputs = parseRevision(revision);
            var pkg = aiService.generateGoFabricPackage(inputs.fields(), revision.getId());
            Map<String, String> files = new java.util.HashMap<>();
            for (var file : pkg.files()) {
                files.put(file.path(), file.content());
            }
            return files;
        } catch (Exception e) {
            return Map.of("ERROR.txt", "No se pudo generar scaffold: " + e.getMessage());
        }
    }

    private String buildQualityReport(Revision revision) {
        try {
            var inputs = parseRevision(revision);
            QualityReportDto report = aiService.validateQuality(inputs.fields(), inputs.openItems());
            StringBuilder sb = new StringBuilder();
            sb.append("# Reporte de Calidad\n\n");
            sb.append(report.summary()).append("\n\n");
            if (report.issues().isEmpty()) {
                sb.append("No se detectaron issues.\n");
            } else {
                sb.append("## Issues encontrados\n\n");
                for (var issue : report.issues()) {
                    sb.append("### ").append(issue.severity()).append(" — ").append(issue.field()).append("\n\n");
                    sb.append(issue.message()).append("\n\n");
                    sb.append("**Sugerencia:** ").append(issue.suggestion()).append("\n\n");
                }
            }
            return sb.toString();
        } catch (Exception e) {
            return "# Reporte de Calidad\n\nNo se pudo generar el reporte: " + e.getMessage() + "\n";
        }
    }

    @SuppressWarnings("unchecked")
    private RevisionInputs parseRevision(Revision revision) {
        try {
            Map<String, String> fields = objectMapper.readValue(revision.getFields(), Map.class);
            List<Map<String, Object>> openItems = objectMapper.readValue(revision.getOpenItems(), List.class);
            return new RevisionInputs(fields, openItems);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to parse revision fields", e);
        }
    }

    private record RevisionInputs(Map<String, String> fields, List<Map<String, Object>> openItems) {
    }
}
