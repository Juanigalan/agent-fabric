package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.BusinessModelCanvasDto;
import com.softtek.agentic.fabric.dto.SaveBusinessModelCanvasRequest;
import com.softtek.agentic.fabric.entity.BusinessModelCanvas;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.repository.BusinessModelCanvasRepository;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class BusinessModelCanvasService {

    private final BusinessModelCanvasRepository canvasRepository;
    private final RevisionRepository revisionRepository;

    public BusinessModelCanvasService(BusinessModelCanvasRepository canvasRepository, RevisionRepository revisionRepository) {
        this.canvasRepository = canvasRepository;
        this.revisionRepository = revisionRepository;
    }

    @Transactional(readOnly = true)
    public BusinessModelCanvasDto findByRevision(UUID revisionId) {
        return canvasRepository.findByRevisionId(revisionId)
                .map(BusinessModelCanvasDto::fromEntity)
                .orElse(null);
    }

    @Transactional
    public BusinessModelCanvasDto save(SaveBusinessModelCanvasRequest request) {
        Revision revision = revisionRepository.findById(request.revisionId())
                .orElseThrow(() -> new IllegalArgumentException("Revisión no encontrada"));

        BusinessModelCanvas canvas = canvasRepository.findByRevisionId(request.revisionId())
                .orElseGet(() -> BusinessModelCanvas.builder().revision(revision).build());

        canvas.setCustomerSegments(request.customerSegments());
        canvas.setValuePropositions(request.valuePropositions());
        canvas.setChannels(request.channels());
        canvas.setCustomerRelationships(request.customerRelationships());
        canvas.setRevenueStreams(request.revenueStreams());
        canvas.setKeyResources(request.keyResources());
        canvas.setKeyActivities(request.keyActivities());
        canvas.setKeyPartnerships(request.keyPartnerships());
        canvas.setCostStructure(request.costStructure());
        canvas.setStatus(parseStatus(request.status()));

        return BusinessModelCanvasDto.fromEntity(canvasRepository.save(canvas));
    }

    private BusinessModelCanvas.Status parseStatus(String status) {
        try {
            return BusinessModelCanvas.Status.valueOf(status != null ? status.toUpperCase() : "DRAFT");
        } catch (IllegalArgumentException e) {
            return BusinessModelCanvas.Status.DRAFT;
        }
    }
}
