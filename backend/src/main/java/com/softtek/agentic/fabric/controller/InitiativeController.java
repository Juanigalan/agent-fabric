package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.CreateInitiativeRequest;
import com.softtek.agentic.fabric.entity.Initiative;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.UserRepository;
import com.softtek.agentic.fabric.security.CurrentUserUtil;
import com.softtek.agentic.fabric.service.InitiativeService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/initiatives")
public class InitiativeController {

    private final InitiativeService initiativeService;
    private final UserRepository userRepository;

    public InitiativeController(InitiativeService initiativeService, UserRepository userRepository) {
        this.initiativeService = initiativeService;
        this.userRepository = userRepository;
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<Initiative>> listByProject(@PathVariable UUID projectId) {
        return ResponseEntity.ok(initiativeService.listInitiatives(projectId));
    }

    @PostMapping
    public ResponseEntity<Initiative> createInitiative(@Valid @RequestBody CreateInitiativeRequest request) {
        UserEntity creator = getCurrentUser();
        return ResponseEntity.ok(initiativeService.createInitiative(request, creator));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Initiative> getInitiative(@PathVariable UUID id) {
        return ResponseEntity.ok(initiativeService.getInitiative(id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Initiative> updateStatus(@PathVariable UUID id, @RequestParam Initiative.Status status) {
        return ResponseEntity.ok(initiativeService.updateStatus(id, status));
    }

    private UserEntity getCurrentUser() {
        return userRepository.findById(CurrentUserUtil.getCurrentUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
