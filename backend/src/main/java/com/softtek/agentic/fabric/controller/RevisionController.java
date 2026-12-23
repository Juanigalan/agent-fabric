package com.softtek.agentic.fabric.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.dto.UpdateFieldsRequest;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.UserRepository;
import com.softtek.agentic.fabric.security.CurrentUserUtil;
import com.softtek.agentic.fabric.service.FieldPermissionService;
import com.softtek.agentic.fabric.service.RevisionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/revisions")
public class RevisionController {

    private final RevisionService revisionService;
    private final UserRepository userRepository;
    private final FieldPermissionService fieldPermissionService;
    private final ObjectMapper objectMapper;

    public RevisionController(RevisionService revisionService, UserRepository userRepository,
                              FieldPermissionService fieldPermissionService, ObjectMapper objectMapper) {
        this.revisionService = revisionService;
        this.userRepository = userRepository;
        this.fieldPermissionService = fieldPermissionService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/initiative/{initiativeId}")
    public ResponseEntity<List<Revision>> listByInitiative(@PathVariable UUID initiativeId) {
        return ResponseEntity.ok(revisionService.getRevisionHistory(initiativeId));
    }

    @GetMapping("/initiative/{initiativeId}/current")
    public ResponseEntity<Revision> getCurrent(@PathVariable UUID initiativeId) {
        return ResponseEntity.ok(revisionService.getCurrentRevision(initiativeId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Revision> getRevision(@PathVariable UUID id) {
        return ResponseEntity.ok(revisionService.getRevision(id));
    }

    @PatchMapping("/{id}/fields")
    public ResponseEntity<Revision> updateFields(@PathVariable UUID id, @Valid @RequestBody UpdateFieldsRequest request) {
        UserEntity editor = getCurrentUser();
        fieldPermissionService.validateFieldPermissions(editor, request.fields());
        return ResponseEntity.ok(revisionService.updateFields(id, request, editor));
    }

    @PostMapping("/initiative/{initiativeId}/new")
    public ResponseEntity<Revision> createNewRevision(@PathVariable UUID initiativeId) {
        UserEntity creator = getCurrentUser();
        return ResponseEntity.ok(revisionService.createNewRevision(initiativeId, creator));
    }

    @PostMapping("/{id}/publish")
    public ResponseEntity<Revision> publishRevision(@PathVariable UUID id) {
        return ResponseEntity.ok(revisionService.publishRevision(id));
    }

    private UserEntity getCurrentUser() {
        return userRepository.findById(CurrentUserUtil.getCurrentUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
