package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.ArchitectureDiagramDto;
import com.softtek.agentic.fabric.dto.ImpactAnalysisRequest;
import com.softtek.agentic.fabric.dto.ImpactAnalysisResponse;
import com.softtek.agentic.fabric.dto.SaveArchitectureDiagramRequest;
import com.softtek.agentic.fabric.entity.*;
import com.softtek.agentic.fabric.repository.ArchitectureDiagramRepository;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class ArchitectureDiagramService {

    private final ArchitectureDiagramRepository diagramRepository;
    private final RevisionRepository revisionRepository;

    public ArchitectureDiagramService(ArchitectureDiagramRepository diagramRepository,
                                      RevisionRepository revisionRepository) {
        this.diagramRepository = diagramRepository;
        this.revisionRepository = revisionRepository;
    }

    @Transactional(readOnly = true)
    public Optional<ArchitectureDiagramDto> findLatestByRevision(UUID revisionId) {
        return diagramRepository.findTopByRevisionIdOrderByVersionDesc(revisionId)
                .map(ArchitectureDiagramDto::fromEntity);
    }

    @Transactional(readOnly = true)
    public List<ArchitectureDiagramDto> findAllByRevision(UUID revisionId) {
        return diagramRepository.findByRevisionIdOrderByVersionDesc(revisionId).stream()
                .map(ArchitectureDiagramDto::fromEntity)
                .toList();
    }

    @Transactional
    public ArchitectureDiagramDto save(UUID revisionId, SaveArchitectureDiagramRequest request) {
        Revision revision = revisionRepository.findById(revisionId)
                .orElseThrow(() -> new IllegalArgumentException("Revisión no encontrada: " + revisionId));

        Optional<ArchitectureDiagram> latestOpt = diagramRepository.findTopByRevisionIdOrderByVersionDesc(revisionId);
        int nextVersion = latestOpt.map(d -> d.getVersion() + 1).orElse(1);

        ArchitectureDiagram diagram = new ArchitectureDiagram();
        diagram.setRevision(revision);
        diagram.setName(request.name() != null ? request.name() : "Arquitectura v" + nextVersion);
        diagram.setDescription(request.description());
        diagram.setVersion(nextVersion);
        diagram.setStatus(ArchitectureDiagram.DiagramStatus.DRAFT);

        List<ArchitectureNode> nodes = new ArrayList<>();
        if (request.nodes() != null) {
            for (SaveArchitectureDiagramRequest.NodeRequest n : request.nodes()) {
                ArchitectureNode node = new ArchitectureNode();
                node.setDiagram(diagram);
                node.setNodeId(n.nodeId() != null ? n.nodeId() : UUID.randomUUID().toString());
                node.setName(n.name());
                node.setDescription(n.description());
                node.setType(parseNodeType(n.type()));
                node.setResponsibilities(n.responsibilities());
                node.setPositionX(n.positionX());
                node.setPositionY(n.positionY());
                node.setStatus(parseNodeStatus(n.status()));
                node.setJustification(n.justification());
                node.setSourceField(n.sourceField());
                node.setApproved(n.approved() != null ? n.approved() : false);
                nodes.add(node);
            }
        }
        diagram.setNodes(nodes);

        List<ArchitectureEdge> edges = new ArrayList<>();
        if (request.edges() != null) {
            for (SaveArchitectureDiagramRequest.EdgeRequest e : request.edges()) {
                ArchitectureEdge edge = new ArchitectureEdge();
                edge.setDiagram(diagram);
                edge.setEdgeId(e.edgeId() != null ? e.edgeId() : UUID.randomUUID().toString());
                edge.setSourceNodeId(e.sourceNodeId());
                edge.setTargetNodeId(e.targetNodeId());
                edge.setType(parseEdgeType(e.type()));
                edge.setLabel(e.label());
                edge.setCompatibilityWarnings(e.compatibilityWarnings());
                edge.setStatus(parseNodeStatus(e.status()));
                edges.add(edge);
            }
        }
        diagram.setEdges(edges);

        ArchitectureDiagram saved = diagramRepository.save(diagram);
        return ArchitectureDiagramDto.fromEntity(saved);
    }

    private ArchitectureNode.NodeType parseNodeType(String value) {
        try {
            return ArchitectureNode.NodeType.valueOf(value != null ? value.toUpperCase() : "SERVICE");
        } catch (IllegalArgumentException e) {
            return ArchitectureNode.NodeType.SERVICE;
        }
    }

    private ArchitectureNode.ValidationStatus parseNodeStatus(String value) {
        try {
            return ArchitectureNode.ValidationStatus.valueOf(value != null ? value.toUpperCase() : "DRAFT");
        } catch (IllegalArgumentException e) {
            return ArchitectureNode.ValidationStatus.DRAFT;
        }
    }

    private ArchitectureEdge.EdgeType parseEdgeType(String value) {
        try {
            return ArchitectureEdge.EdgeType.valueOf(value != null ? value.toUpperCase() : "SYNC");
        } catch (IllegalArgumentException e) {
            return ArchitectureEdge.EdgeType.SYNC;
        }
    }

    @Transactional(readOnly = true)
    public ImpactAnalysisResponse analyzeImpact(UUID revisionId, ImpactAnalysisRequest request) {
        ArchitectureDiagram diagram = diagramRepository.findTopByRevisionIdOrderByVersionDesc(revisionId)
                .orElseThrow(() -> new IllegalArgumentException("No existe diagrama para la revisión: " + revisionId));

        ArchitectureNode changedNode = diagram.getNodes().stream()
                .filter(n -> n.getNodeId().equals(request.nodeId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Nodo no encontrado: " + request.nodeId()));

        List<ImpactAnalysisResponse.ImpactedElement> impacted = new ArrayList<>();
        List<String> recommendations = new ArrayList<>();
        boolean requiresConfirmation = changedNode.getApproved() != null && changedNode.getApproved();

        for (ArchitectureEdge edge : diagram.getEdges()) {
            if (edge.getSourceNodeId().equals(request.nodeId()) || edge.getTargetNodeId().equals(request.nodeId())) {
                ArchitectureNode related = diagram.getNodes().stream()
                        .filter(n -> n.getNodeId().equals(
                                edge.getSourceNodeId().equals(request.nodeId()) ? edge.getTargetNodeId() : edge.getSourceNodeId()))
                        .findFirst().orElse(null);
                if (related != null) {
                    String severity = related.getApproved() != null && related.getApproved() ? "HIGH" : "MEDIUM";
                    impacted.add(new ImpactAnalysisResponse.ImpactedElement(
                            "NODE",
                            related.getNodeId(),
                            related.getName(),
                            "Está conectado con " + changedNode.getName() + " mediante " + edge.getType(),
                            severity
                    ));
                }
            }
        }

        if (changedNode.getType() == ArchitectureNode.NodeType.DATABASE) {
            impacted.add(new ImpactAnalysisResponse.ImpactedElement(
                    "DATA",
                    changedNode.getNodeId(),
                    changedNode.getName(),
                    "Cambiar la base de datos puede requerir migración de datos y ajustes en esquemas.",
                    "HIGH"
            ));
            recommendations.add("Evaluar migración de datos y scripts de rollback.");
        }

        if (changedNode.getType() == ArchitectureNode.NodeType.API || changedNode.getType() == ArchitectureNode.NodeType.GATEWAY) {
            recommendations.add("Revisar contratos de API y consumidores afectados.");
        }

        if (impacted.isEmpty()) {
            recommendations.add("No se detectaron dependencias directas. Verificar manualmente integraciones externas.");
        }

        if (requiresConfirmation) {
            recommendations.add("Este componente está aprobado. Se requiere confirmación explícita para modificarlo.");
        }

        return new ImpactAnalysisResponse(
                changedNode.getNodeId(),
                changedNode.getName(),
                impacted,
                recommendations,
                requiresConfirmation
        );
    }
}
