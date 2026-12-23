package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.GenesisDesignDto;
import com.softtek.agentic.fabric.dto.SaveGenesisDesignRequest;
import com.softtek.agentic.fabric.service.GenesisDesignService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/genesis-design")
public class GenesisDesignController {

    private final GenesisDesignService genesisDesignService;

    public GenesisDesignController(GenesisDesignService genesisDesignService) {
        this.genesisDesignService = genesisDesignService;
    }

    @GetMapping("/revision/{revisionId}")
    public ResponseEntity<GenesisDesignDto> getByRevision(@PathVariable UUID revisionId) {
        GenesisDesignDto dto = genesisDesignService.findByRevision(revisionId);
        return dto != null ? ResponseEntity.ok(dto) : ResponseEntity.notFound().build();
    }

    @PostMapping
    public ResponseEntity<GenesisDesignDto> save(@Valid @RequestBody SaveGenesisDesignRequest request) {
        return ResponseEntity.ok(genesisDesignService.save(request));
    }
}
