package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.BusinessModelCanvasDto;
import com.softtek.agentic.fabric.dto.SaveBusinessModelCanvasRequest;
import com.softtek.agentic.fabric.service.BusinessModelCanvasService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/business-model-canvas")
public class BusinessModelCanvasController {

    private final BusinessModelCanvasService canvasService;

    public BusinessModelCanvasController(BusinessModelCanvasService canvasService) {
        this.canvasService = canvasService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<BusinessModelCanvasDto> getByRevision(@PathVariable UUID revisionId) {
        BusinessModelCanvasDto dto = canvasService.findByRevision(revisionId);
        return dto != null ? ResponseEntity.ok(dto) : ResponseEntity.notFound().build();
    }

    @PostMapping
    public ResponseEntity<BusinessModelCanvasDto> save(@Valid @RequestBody SaveBusinessModelCanvasRequest request) {
        return ResponseEntity.ok(canvasService.save(request));
    }
}
