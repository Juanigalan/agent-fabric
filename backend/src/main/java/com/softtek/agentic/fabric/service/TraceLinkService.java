package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.SaveTraceLinkRequest;
import com.softtek.agentic.fabric.dto.TraceLinkDto;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.entity.TraceLink;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import com.softtek.agentic.fabric.repository.TraceLinkRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class TraceLinkService {

    private final TraceLinkRepository traceLinkRepository;
    private final RevisionRepository revisionRepository;

    public TraceLinkService(TraceLinkRepository traceLinkRepository, RevisionRepository revisionRepository) {
        this.traceLinkRepository = traceLinkRepository;
        this.revisionRepository = revisionRepository;
    }

    @Transactional(readOnly = true)
    public List<TraceLinkDto> findByRevision(UUID revisionId) {
        return traceLinkRepository.findByRevisionId(revisionId).stream()
                .map(TraceLinkDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TraceLinkDto> findBySource(UUID revisionId, String sourceType, String sourceId) {
        return traceLinkRepository.findByRevisionIdAndSourceTypeAndSourceId(revisionId, sourceType, sourceId)
                .stream()
                .map(TraceLinkDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TraceLinkDto> findByTarget(UUID revisionId, String targetType, String targetId) {
        return traceLinkRepository.findByRevisionIdAndTargetTypeAndTargetId(revisionId, targetType, targetId)
                .stream()
                .map(TraceLinkDto::fromEntity)
                .toList();
    }

    @Transactional
    public TraceLinkDto save(SaveTraceLinkRequest request) {
        Revision revision = revisionRepository.findById(request.revisionId())
                .orElseThrow(() -> new IllegalArgumentException("Revisión no encontrada"));

        TraceLink link = TraceLink.builder()
                .revision(revision)
                .sourceType(request.sourceType())
                .sourceId(request.sourceId())
                .targetType(request.targetType())
                .targetId(request.targetId())
                .linkType(parseLinkType(request.linkType()))
                .status(parseStatus(request.status()))
                .justification(request.justification())
                .build();

        return TraceLinkDto.fromEntity(traceLinkRepository.save(link));
    }

    @Transactional
    public void delete(UUID id) {
        traceLinkRepository.deleteById(id);
    }

    private TraceLink.LinkType parseLinkType(String value) {
        try {
            return TraceLink.LinkType.valueOf(value != null ? value.toUpperCase() : "DERIVES");
        } catch (IllegalArgumentException e) {
            return TraceLink.LinkType.DERIVES;
        }
    }

    private TraceLink.Status parseStatus(String value) {
        try {
            return TraceLink.Status.valueOf(value != null ? value.toUpperCase() : "VALID");
        } catch (IllegalArgumentException e) {
            return TraceLink.Status.VALID;
        }
    }
}
