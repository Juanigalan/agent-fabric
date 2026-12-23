package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.ArchitectureDiagramDto;
import com.softtek.agentic.fabric.dto.ImpactAnalysisRequest;
import com.softtek.agentic.fabric.dto.ImpactAnalysisResponse;
import com.softtek.agentic.fabric.dto.SaveArchitectureDiagramRequest;
import com.softtek.agentic.fabric.service.ArchitectureDiagramService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/architecture-diagrams")
public class ArchitectureDiagramController {

    private final ArchitectureDiagramService diagramService;

    public ArchitectureDiagramController(ArchitectureDiagramService diagramService) {
        this.diagramService = diagramService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<ArchitectureDiagramDto> getLatestByRevision(@PathVariable UUID revisionId) {
        return diagramService.findLatestByRevision(revisionId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/revision/{revisionId}/history")
    public ResponseEntity<List<ArchitectureDiagramDto>> getHistoryByRevision(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(diagramService.findAllByRevision(revisionId));
    }

    @PostMapping("/revision/{revisionId}")
    public ResponseEntity<ArchitectureDiagramDto> saveDiagram(
            @PathVariable UUID revisionId,
            @Valid @RequestBody SaveArchitectureDiagramRequest request) {
        return ResponseEntity.ok(diagramService.save(revisionId, request));
    }

    @PostMapping("/impact-analysis/{revisionId}")
    public ResponseEntity<ImpactAnalysisResponse> analyzeImpact(
            @PathVariable UUID revisionId,
            @Valid @RequestBody ImpactAnalysisRequest request) {
        return ResponseEntity.ok(diagramService.analyzeImpact(revisionId, request));
    }
}
