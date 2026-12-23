package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.CreateInitiativeRequest;
import com.softtek.agentic.fabric.entity.Initiative;
import com.softtek.agentic.fabric.entity.Project;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.InitiativeRepository;
import com.softtek.agentic.fabric.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class InitiativeService {

    private final InitiativeRepository initiativeRepository;
    private final ProjectRepository projectRepository;
    private final RevisionService revisionService;

    public InitiativeService(InitiativeRepository initiativeRepository,
                             ProjectRepository projectRepository,
                             RevisionService revisionService) {
        this.initiativeRepository = initiativeRepository;
        this.projectRepository = projectRepository;
        this.revisionService = revisionService;
    }

    @Transactional
    public Initiative createInitiative(CreateInitiativeRequest request, UserEntity creator) {
        Project project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new RuntimeException("Project not found"));

        Initiative initiative = Initiative.builder()
                .project(project)
                .code(request.code())
                .title(request.title())
                .createdBy(creator)
                .build();

        Initiative saved = initiativeRepository.save(initiative);
        revisionService.createInitialRevision(saved, creator);
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Initiative> listInitiatives(UUID projectId) {
        return initiativeRepository.findByProjectIdOrderByUpdatedAtDesc(projectId);
    }

    @Transactional(readOnly = true)
    public Initiative getInitiative(UUID id) {
        return initiativeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Initiative not found"));
    }

    @Transactional
    public Initiative updateStatus(UUID id, Initiative.Status status) {
        Initiative initiative = getInitiative(id);
        initiative.setStatus(status);
        return initiativeRepository.save(initiative);
    }
}
