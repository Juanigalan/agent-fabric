package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.RequirementCatalogDto;
import com.softtek.agentic.fabric.dto.SaveRequirementCatalogRequest;
import com.softtek.agentic.fabric.entity.RequirementCatalog;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.repository.RequirementCatalogRepository;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
public class RequirementCatalogService {

    private final RequirementCatalogRepository catalogRepository;
    private final RevisionRepository revisionRepository;

    public RequirementCatalogService(RequirementCatalogRepository catalogRepository, RevisionRepository revisionRepository) {
        this.catalogRepository = catalogRepository;
        this.revisionRepository = revisionRepository;
    }

    @Transactional(readOnly = true)
    public RequirementCatalogDto findByRevision(UUID revisionId) {
        return catalogRepository.findByRevisionId(revisionId)
                .map(RequirementCatalogDto::fromEntity)
                .orElse(null);
    }

    @Transactional
    public RequirementCatalogDto save(SaveRequirementCatalogRequest request) {
        Revision revision = revisionRepository.findById(request.revisionId())
                .orElseThrow(() -> new IllegalArgumentException("Revisión no encontrada"));

        RequirementCatalog catalog = catalogRepository.findByRevisionId(request.revisionId())
                .orElseGet(() -> RequirementCatalog.builder().revision(revision).build());

        catalog.setCatalog(request.catalog() != null ? request.catalog() : Map.of("epics", java.util.List.of()));
        catalog.setStatus(parseStatus(request.status()));

        return RequirementCatalogDto.fromEntity(catalogRepository.save(catalog));
    }

    private RequirementCatalog.Status parseStatus(String status) {
        try {
            return RequirementCatalog.Status.valueOf(status != null ? status.toUpperCase() : "DRAFT");
        } catch (IllegalArgumentException e) {
            return RequirementCatalog.Status.DRAFT;
        }
    }
}
