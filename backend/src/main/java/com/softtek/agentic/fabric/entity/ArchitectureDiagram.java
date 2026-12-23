package com.softtek.agentic.fabric.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "architecture_diagram")
public class ArchitectureDiagram {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "revision_id", nullable = false)
    private Revision revision;

    @Column(nullable = false)
    private String name;

    @Column(length = 2000)
    private String description;

    @OneToMany(mappedBy = "diagram", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<ArchitectureNode> nodes = new ArrayList<>();

    @OneToMany(mappedBy = "diagram", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<ArchitectureEdge> edges = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DiagramStatus status = DiagramStatus.DRAFT;

    @Column(nullable = false)
    private Integer version = 1;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    public enum DiagramStatus {
        DRAFT, PROPOSED, CONFIRMED, APPROVED
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public Revision getRevision() { return revision; }
    public void setRevision(Revision revision) { this.revision = revision; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<ArchitectureNode> getNodes() { return nodes; }
    public void setNodes(List<ArchitectureNode> nodes) { this.nodes = nodes; }

    public List<ArchitectureEdge> getEdges() { return edges; }
    public void setEdges(List<ArchitectureEdge> edges) { this.edges = edges; }

    public DiagramStatus getStatus() { return status; }
    public void setStatus(DiagramStatus status) { this.status = status; }

    public Integer getVersion() { return version; }
    public void setVersion(Integer version) { this.version = version; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
