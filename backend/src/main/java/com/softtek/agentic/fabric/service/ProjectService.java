package com.softtek.agentic.fabric.service;

import com.softtek.agentic.fabric.dto.CreateProjectRequest;
import com.softtek.agentic.fabric.entity.Organization;
import com.softtek.agentic.fabric.entity.Project;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.OrganizationRepository;
import com.softtek.agentic.fabric.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final OrganizationRepository organizationRepository;

    public ProjectService(ProjectRepository projectRepository, OrganizationRepository organizationRepository) {
        this.projectRepository = projectRepository;
        this.organizationRepository = organizationRepository;
    }

    @Transactional
    public Project createProject(UUID organizationId, CreateProjectRequest request, UserEntity creator) {
        Organization organization = organizationRepository.findById(organizationId)
                .orElseThrow(() -> new RuntimeException("Organization not found"));

        Project project = Project.builder()
                .organization(organization)
                .name(request.name())
                .description(request.description())
                .templateKey(request.templateKey())
                .build();

        return projectRepository.save(project);
    }

    @Transactional(readOnly = true)
    public List<Project> listProjects(UUID organizationId) {
        return projectRepository.findByOrganizationIdOrderByName(organizationId);
    }

    @Transactional(readOnly = true)
    public Project getProject(UUID id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Project not found"));
    }

    @Transactional
    public void deleteProject(UUID id) {
        projectRepository.deleteById(id);
    }
}
