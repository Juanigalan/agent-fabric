package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.DecisionLogDto;
import com.softtek.agentic.fabric.dto.SaveDecisionRequest;
import com.softtek.agentic.fabric.entity.DecisionLog;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.repository.DecisionLogRepository;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class DecisionLogService {

    private final DecisionLogRepository decisionLogRepository;
    private final RevisionRepository revisionRepository;

    public DecisionLogService(DecisionLogRepository decisionLogRepository, RevisionRepository revisionRepository) {
        this.decisionLogRepository = decisionLogRepository;
        this.revisionRepository = revisionRepository;
    }

    @Transactional(readOnly = true)
    public List<DecisionLogDto> findByRevision(UUID revisionId) {
        return decisionLogRepository.findByRevisionId(revisionId).stream()
                .map(DecisionLogDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public DecisionLogDto findByRevisionAndCode(UUID revisionId, String decisionCode) {
        return decisionLogRepository.findByRevisionIdAndDecisionCode(revisionId, decisionCode)
                .map(DecisionLogDto::fromEntity)
                .orElseThrow(() -> new IllegalArgumentException("Decisión no encontrada"));
    }

    @Transactional
    public DecisionLogDto save(SaveDecisionRequest request) {
        Revision revision = revisionRepository.findById(request.revisionId())
                .orElseThrow(() -> new IllegalArgumentException("Revisión no encontrada"));

        DecisionLog decision = decisionLogRepository
                .findByRevisionIdAndDecisionCode(request.revisionId(), request.decisionCode())
                .orElseGet(() -> DecisionLog.builder()
                        .revision(revision)
                        .decisionCode(request.decisionCode())
                        .build());

        decision.setTitle(request.title());
        decision.setDetail(request.detail());
        decision.setStatus(parseStatus(request.status()));
        decision.setBlocking(request.blocking() != null ? request.blocking() : false);
        decision.setSource(request.source());
        decision.setSourceId(request.sourceId());
        decision.setOwner(request.owner());

        return DecisionLogDto.fromEntity(decisionLogRepository.save(decision));
    }

    @Transactional
    public void delete(UUID id) {
        decisionLogRepository.deleteById(id);
    }

    private DecisionLog.Status parseStatus(String status) {
        try {
            return DecisionLog.Status.valueOf(status != null ? status.toUpperCase() : "DRAFT");
        } catch (IllegalArgumentException e) {
            return DecisionLog.Status.DRAFT;
        }
    }
}
