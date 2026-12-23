package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.service.ExportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/export")
public class ExportController {

    private final ExportService exportService;

    public ExportController(ExportService exportService) {
        this.exportService = exportService;
    }

    @GetMapping("/{revisionId}/download")
    public ResponseEntity<byte[]> downloadPackage(@PathVariable UUID revisionId) {
        byte[] zip = exportService.exportPackage(revisionId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
        headers.setContentDispositionFormData("attachment", "ai-development-package.zip");

        return ResponseEntity.ok()
                .headers(headers)
                .body(zip);
    }

    @GetMapping("/{revisionId}/preview")
    public ResponseEntity<Map<String, String>> previewPackage(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(exportService.previewPackage(revisionId));
    }
}
