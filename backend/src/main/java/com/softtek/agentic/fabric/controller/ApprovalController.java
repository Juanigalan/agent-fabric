package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.ApprovalRequest;
import com.softtek.agentic.fabric.entity.Approval;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.UserRepository;
import com.softtek.agentic.fabric.security.CurrentUserUtil;
import com.softtek.agentic.fabric.security.Role;
import com.softtek.agentic.fabric.service.ApprovalService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/approvals")
public class ApprovalController {

    private final ApprovalService approvalService;
    private final UserRepository userRepository;

    public ApprovalController(ApprovalService approvalService, UserRepository userRepository) {
        this.approvalService = approvalService;
        this.userRepository = userRepository;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<List<Approval>> listByRevision(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(approvalService.getApprovalsByRevision(revisionId));
    }

    @PostMapping("/revision/{revisionId}/role/{role}")
    public ResponseEntity<Approval> submitApproval(@PathVariable UUID revisionId,
                                                    @PathVariable Role role,
                                                    @Valid @RequestBody ApprovalRequest request) {
        UserEntity user = getCurrentUser();
        return ResponseEntity.ok(approvalService.submitApproval(revisionId, role, request, user));
    }

    @GetMapping("/revision/{revisionId}/ready-to-build")
    public ResponseEntity<ApprovalService.ReadyToBuildCheck> checkReadyToBuild(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(approvalService.checkReadyToBuild(revisionId));
    }

    private UserEntity getCurrentUser() {
        return userRepository.findById(CurrentUserUtil.getCurrentUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
