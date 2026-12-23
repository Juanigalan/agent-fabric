package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.DecisionLogDto;
import com.softtek.agentic.fabric.dto.SaveDecisionRequest;
import com.softtek.agentic.fabric.service.DecisionLogService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/decisions")
public class DecisionLogController {

    private final DecisionLogService decisionLogService;

    public DecisionLogController(DecisionLogService decisionLogService) {
        this.decisionLogService = decisionLogService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<List<DecisionLogDto>> listByRevision(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(decisionLogService.findByRevision(revisionId));
    }

    @PostMapping
    public ResponseEntity<DecisionLogDto> save(@Valid @RequestBody SaveDecisionRequest request) {
        return ResponseEntity.ok(decisionLogService.save(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        decisionLogService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
