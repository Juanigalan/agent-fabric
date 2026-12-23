package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.service.FridaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/frida")
public class FridaController {

    private final FridaService fridaService;

    public FridaController(FridaService fridaService) {
        this.fridaService = fridaService;
    }

    @PostMapping("/send-package/{revisionId}")
    public ResponseEntity<Map<String, Object>> sendPackage(@PathVariable UUID revisionId) {
        return ResponseEntity.ok(fridaService.sendPackage(revisionId));
    }

    @GetMapping("/status/{ticketId}")
    public ResponseEntity<Map<String, Object>> getStatus(@PathVariable String ticketId) {
        return ResponseEntity.ok(fridaService.getStatus(ticketId));
    }

    @PostMapping("/webhook/{ticketId}")
    public ResponseEntity<Void> webhook(@PathVariable String ticketId, @RequestBody Map<String, Object> payload) {
        String status = payload.getOrDefault("status", "COMPLETED").toString();
        fridaService.updateStatus(ticketId, status);
        return ResponseEntity.ok().build();
    }
}
