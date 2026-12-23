package com.softtek.agentic.fabric.repository;

import com.softtek.agentic.fabric.entity.DecisionLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DecisionLogRepository extends JpaRepository<DecisionLog, UUID> {
    List<DecisionLog> findByRevisionId(UUID revisionId);
    Optional<DecisionLog> findByRevisionIdAndDecisionCode(UUID revisionId, String decisionCode);
    List<DecisionLog> findByRevisionIdAndBlockingTrueAndStatusNot(UUID revisionId, DecisionLog.Status status);
}
