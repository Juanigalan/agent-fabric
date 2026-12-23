package com.softtek.agentic.fabric.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "business_model_canvas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BusinessModelCanvas {

    public enum Status {
        DRAFT, PROPOSED, CONFIRMED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "revision_id", nullable = false)
    private Revision revision;

    @Column(name = "customer_segments", columnDefinition = "TEXT")
    private String customerSegments;

    @Column(name = "value_propositions", columnDefinition = "TEXT")
    private String valuePropositions;

    @Column(columnDefinition = "TEXT")
    private String channels;

    @Column(name = "customer_relationships", columnDefinition = "TEXT")
    private String customerRelationships;

    @Column(name = "revenue_streams", columnDefinition = "TEXT")
    private String revenueStreams;

    @Column(name = "key_resources", columnDefinition = "TEXT")
    private String keyResources;

    @Column(name = "key_activities", columnDefinition = "TEXT")
    private String keyActivities;

    @Column(name = "key_partnerships", columnDefinition = "TEXT")
    private String keyPartnerships;

    @Column(name = "cost_structure", columnDefinition = "TEXT")
    private String costStructure;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.DRAFT;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
