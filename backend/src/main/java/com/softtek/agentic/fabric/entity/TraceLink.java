package com.softtek.agentic.fabric.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "trace_link")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TraceLink {

    public enum LinkType {
        DERIVES, DEPENDS, VALIDATES, IMPLEMENTS, DECIDES, REFINES
    }

    public enum Status {
        VALID, INVALID, SUSPECT, OBSOLETE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "revision_id", nullable = false)
    private Revision revision;

    @Column(name = "source_type", nullable = false)
    private String sourceType;

    @Column(name = "source_id", nullable = false)
    private String sourceId;

    @Column(name = "target_type", nullable = false)
    private String targetType;

    @Column(name = "target_id", nullable = false)
    private String targetId;

    @Enumerated(EnumType.STRING)
    @Column(name = "link_type", nullable = false)
    @Builder.Default
    private LinkType linkType = LinkType.DERIVES;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.VALID;

    @Column(columnDefinition = "TEXT")
    private String justification;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
