package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.CreateProjectRequest;
import com.softtek.agentic.fabric.entity.Project;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.UserRepository;
import com.softtek.agentic.fabric.security.CurrentUserUtil;
import com.softtek.agentic.fabric.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/projects")
public class ProjectController {

    private final ProjectService projectService;
    private final UserRepository userRepository;

    public ProjectController(ProjectService projectService, UserRepository userRepository) {
        this.projectService = projectService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<List<Project>> listProjects() {
        UUID orgId = CurrentUserUtil.getCurrentOrganizationId();
        return ResponseEntity.ok(projectService.listProjects(orgId));
    }

    @PostMapping
    public ResponseEntity<Project> createProject(@Valid @RequestBody CreateProjectRequest request) {
        UUID orgId = CurrentUserUtil.getCurrentOrganizationId();
        UserEntity creator = getCurrentUser();
        return ResponseEntity.ok(projectService.createProject(orgId, request, creator));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Project> getProject(@PathVariable UUID id) {
        return ResponseEntity.ok(projectService.getProject(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProject(@PathVariable UUID id) {
        projectService.deleteProject(id);
        return ResponseEntity.noContent().build();
    }

    private UserEntity getCurrentUser() {
        return userRepository.findById(CurrentUserUtil.getCurrentUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
