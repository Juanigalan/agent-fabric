package com.softtek.agentic.fabric.artifact;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/artifacts")
public class ArtifactController {

    private final ArtifactService artifactService;

    public ArtifactController(ArtifactService artifactService) {
        this.artifactService = artifactService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<List<Artifact>> listByRevision(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(artifactService.findByRevision(revisionId));
    }

    @PatchMapping("/{artifactId}/status")
    public ResponseEntity<Artifact> updateStatus(@PathVariable UUID artifactId, @RequestParam ArtifactStatus status) {
        return ResponseEntity.ok(artifactService.updateStatus(artifactId, status));
    }
}
