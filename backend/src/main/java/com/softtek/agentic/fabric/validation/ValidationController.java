package com.softtek.agentic.fabric.validation;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/validation")
public class ValidationController {

    private final ValidationService validationService;

    public ValidationController(ValidationService validationService) {
        this.validationService = validationService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<ValidationReport> validateRevision(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(validationService.validateRevision(revisionId));
    }
}
