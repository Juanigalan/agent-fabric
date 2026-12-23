package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.RequirementCatalogDto;
import com.softtek.agentic.fabric.dto.SaveRequirementCatalogRequest;
import com.softtek.agentic.fabric.service.RequirementCatalogService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/requirement-catalog")
public class RequirementCatalogController {

    private final RequirementCatalogService catalogService;

    public RequirementCatalogController(RequirementCatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<RequirementCatalogDto> getByRevision(@PathVariable UUID revisionId) {
        RequirementCatalogDto dto = catalogService.findByRevision(revisionId);
        return dto != null ? ResponseEntity.ok(dto) : ResponseEntity.notFound().build();
    }

    @PostMapping
    public ResponseEntity<RequirementCatalogDto> save(@Valid @RequestBody SaveRequirementCatalogRequest request) {
        return ResponseEntity.ok(catalogService.save(request));
    }
}
