package com.softtek.agentic.fabric.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "architecture_node")
public class ArchitectureNode {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "diagram_id", nullable = false)
    private ArchitectureDiagram diagram;

    @Column(nullable = false)
    private String nodeId;

    @Column(nullable = false)
    private String name;

    @Column(length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NodeType type = NodeType.SERVICE;

    @Column(length = 2000)
    private String responsibilities;

    @Column(name = "position_x")
    private Double positionX;
    @Column(name = "position_y")
    private Double positionY;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ValidationStatus status = ValidationStatus.DRAFT;

    @Column(length = 2000)
    private String justification;

    @Column(length = 1000)
    private String sourceField;

    private Boolean approved = false;

    public enum NodeType {
        APPLICATION, SERVICE, API, DATABASE, INTEGRATION, INFRASTRUCTURE, CLIENT, GATEWAY, MESSAGE_BROKER, OTHER
    }

    public enum ValidationStatus {
        DRAFT, PROPOSED, CONFIRMED, PENDING_REVIEW
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public ArchitectureDiagram getDiagram() { return diagram; }
    public void setDiagram(ArchitectureDiagram diagram) { this.diagram = diagram; }

    public String getNodeId() { return nodeId; }
    public void setNodeId(String nodeId) { this.nodeId = nodeId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public NodeType getType() { return type; }
    public void setType(NodeType type) { this.type = type; }

    public String getResponsibilities() { return responsibilities; }
    public void setResponsibilities(String responsibilities) { this.responsibilities = responsibilities; }

    public Double getPositionX() { return positionX; }
    public void setPositionX(Double positionX) { this.positionX = positionX; }

    public Double getPositionY() { return positionY; }
    public void setPositionY(Double positionY) { this.positionY = positionY; }

    public ValidationStatus getStatus() { return status; }
    public void setStatus(ValidationStatus status) { this.status = status; }

    public String getJustification() { return justification; }
    public void setJustification(String justification) { this.justification = justification; }

    public String getSourceField() { return sourceField; }
    public void setSourceField(String sourceField) { this.sourceField = sourceField; }

    public Boolean getApproved() { return approved; }
    public void setApproved(Boolean approved) { this.approved = approved; }
}
