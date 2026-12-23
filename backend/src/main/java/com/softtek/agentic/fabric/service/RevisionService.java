package com.softtek.agentic.fabric.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.dto.UpdateFieldsRequest;
import com.softtek.agentic.fabric.entity.Initiative;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.InitiativeRepository;
import com.softtek.agentic.fabric.repository.RevisionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class RevisionService {

    private final RevisionRepository revisionRepository;
    private final InitiativeRepository initiativeRepository;
    private final ObjectMapper objectMapper;

    public RevisionService(RevisionRepository revisionRepository,
                           InitiativeRepository initiativeRepository,
                           ObjectMapper objectMapper) {
        this.revisionRepository = revisionRepository;
        this.initiativeRepository = initiativeRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Revision createInitialRevision(Initiative initiative, UserEntity creator) {
        Revision revision = Revision.builder()
                .initiative(initiative)
                .revisionNumber(1)
                .createdBy(creator)
                .build();

        Revision saved = revisionRepository.save(revision);
        initiative.setCurrentRevision(1);
        initiativeRepository.save(initiative);
        return saved;
    }

    @Transactional(readOnly = true)
    public Revision getRevision(UUID id) {
        return revisionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Revision not found"));
    }

    @Transactional(readOnly = true)
    public Revision getCurrentRevision(UUID initiativeId) {
        return revisionRepository.findTopByInitiativeIdOrderByRevisionNumberDesc(initiativeId)
                .orElseThrow(() -> new RuntimeException("No revisions found"));
    }

    @Transactional(readOnly = true)
    public List<Revision> getRevisionHistory(UUID initiativeId) {
        return revisionRepository.findByInitiativeIdOrderByRevisionNumberDesc(initiativeId);
    }

    @Transactional
    public Revision updateFields(UUID revisionId, UpdateFieldsRequest request, UserEntity editor) {
        Revision revision = getRevision(revisionId);

        if (revision.getState() != Revision.State.DRAFT) {
            throw new RuntimeException("Cannot edit a published revision");
        }

        try {
            revision.setFields(objectMapper.writeValueAsString(request.fields()));
            if (request.openItems() != null) {
                revision.setOpenItems(normalizeJson(request.openItems()));
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize revision fields", e);
        }

        return revisionRepository.save(revision);
    }

    private String normalizeJson(String json) {
        if (json == null || json.isBlank()) {
            return json;
        }
        try {
            return objectMapper.writeValueAsString(objectMapper.readTree(json));
        } catch (Exception e) {
            return json;
        }
    }

    @Transactional
    public Revision publishRevision(UUID revisionId) {
        Revision revision = getRevision(revisionId);
        revision.setState(Revision.State.PUBLISHED);
        return revisionRepository.save(revision);
    }

    @Transactional
    public Revision saveUserStories(UUID revisionId, String json) {
        Revision revision = getRevision(revisionId);
        revision.setGeneratedUserStories(json);
        return revisionRepository.save(revision);
    }

    @Transactional
    public Revision saveBacklog(UUID revisionId, String json) {
        Revision revision = getRevision(revisionId);
        revision.setGeneratedBacklog(json);
        return revisionRepository.save(revision);
    }

    @Transactional
    public Revision saveOpenApi(UUID revisionId, String json) {
        Revision revision = getRevision(revisionId);
        revision.setGeneratedOpenApi(json);
        return revisionRepository.save(revision);
    }

    @Transactional
    public Revision saveScaffold(UUID revisionId, String json) {
        Revision revision = getRevision(revisionId);
        revision.setGeneratedScaffold(json);
        return revisionRepository.save(revision);
    }

    @Transactional
    public Revision createNewRevision(UUID initiativeId, UserEntity creator) {
        Revision current = getCurrentRevision(initiativeId);
        Initiative initiative = current.getInitiative();

        int nextNumber = current.getRevisionNumber() + 1;
        Revision revision = Revision.builder()
                .initiative(initiative)
                .revisionNumber(nextNumber)
                .fields(current.getFields())
                .openItems(current.getOpenItems())
                .createdBy(creator)
                .build();

        Revision saved = revisionRepository.save(revision);
        initiative.setCurrentRevision(nextNumber);
        initiativeRepository.save(initiative);
        return saved;
    }
}
