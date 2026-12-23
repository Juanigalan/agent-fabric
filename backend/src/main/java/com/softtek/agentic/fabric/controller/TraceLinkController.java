package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.SaveTraceLinkRequest;
import com.softtek.agentic.fabric.dto.TraceLinkDto;
import com.softtek.agentic.fabric.service.TraceLinkService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/trace-links")
public class TraceLinkController {

    private final TraceLinkService traceLinkService;

    public TraceLinkController(TraceLinkService traceLinkService) {
        this.traceLinkService = traceLinkService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<List<TraceLinkDto>> listByRevision(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(traceLinkService.findByRevision(revisionId));
    }

    @GetMapping("/revision/{revisionId}/source")
    public ResponseEntity<List<TraceLinkDto>> listBySource(
            @PathVariable UUID revisionId,
            @RequestParam String type,
            @RequestParam String id) {
        return ResponseEntity.ok(traceLinkService.findBySource(revisionId, type, id));
    }

    @GetMapping("/revision/{revisionId}/target")
    public ResponseEntity<List<TraceLinkDto>> listByTarget(
            @PathVariable UUID revisionId,
            @RequestParam String type,
            @RequestParam String id) {
        return ResponseEntity.ok(traceLinkService.findByTarget(revisionId, type, id));
    }

    @PostMapping
    public ResponseEntity<TraceLinkDto> save(@Valid @RequestBody SaveTraceLinkRequest request) {
        return ResponseEntity.ok(traceLinkService.save(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        traceLinkService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
