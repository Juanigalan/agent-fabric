package com.softtek.agentic.fabric.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "architecture_edge")
public class ArchitectureEdge {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "diagram_id", nullable = false)
    private ArchitectureDiagram diagram;

    @Column(nullable = false)
    private String edgeId;

    @Column(nullable = false)
    private String sourceNodeId;

    @Column(nullable = false)
    private String targetNodeId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EdgeType type = EdgeType.SYNC;

    private String label;

    @Column(length = 1000)
    private String compatibilityWarnings;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ArchitectureNode.ValidationStatus status = ArchitectureNode.ValidationStatus.DRAFT;

    public enum EdgeType {
        SYNC, ASYNC, DATA, DEPENDS_ON, EVENT
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public ArchitectureDiagram getDiagram() { return diagram; }
    public void setDiagram(ArchitectureDiagram diagram) { this.diagram = diagram; }

    public String getEdgeId() { return edgeId; }
    public void setEdgeId(String edgeId) { this.edgeId = edgeId; }

    public String getSourceNodeId() { return sourceNodeId; }
    public void setSourceNodeId(String sourceNodeId) { this.sourceNodeId = sourceNodeId; }

    public String getTargetNodeId() { return targetNodeId; }
    public void setTargetNodeId(String targetNodeId) { this.targetNodeId = targetNodeId; }

    public EdgeType getType() { return type; }
    public void setType(EdgeType type) { this.type = type; }

    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }

    public String getCompatibilityWarnings() { return compatibilityWarnings; }
    public void setCompatibilityWarnings(String compatibilityWarnings) { this.compatibilityWarnings = compatibilityWarnings; }

    public ArchitectureNode.ValidationStatus getStatus() { return status; }
    public void setStatus(ArchitectureNode.ValidationStatus status) { this.status = status; }
}
