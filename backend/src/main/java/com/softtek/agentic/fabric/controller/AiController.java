package com.softtek.agentic.fabric.controller;

import com.softtek.agentic.fabric.dto.ai.*;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.UserRepository;
import com.softtek.agentic.fabric.security.CurrentUserUtil;
import com.softtek.agentic.fabric.security.Role;
import com.softtek.agentic.fabric.service.AiService;
import com.softtek.agentic.fabric.service.RevisionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/ai")
public class AiController {

    private final AiService aiService;
    private final RevisionService revisionService;
    private final UserRepository userRepository;

    public AiController(AiService aiService, RevisionService revisionService, UserRepository userRepository) {
        this.aiService = aiService;
        this.revisionService = revisionService;
        this.userRepository = userRepository;
    }

    @PostMapping("/generate-backlog/{revisionId}")
    public ResponseEntity<BacklogDto> generateBacklog(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        List<Map<String, Object>> openItems = parseOpenItems(revision.getOpenItems());
        return ResponseEntity.ok(aiService.generateBacklog(fields, openItems, revisionId));
    }

    @PostMapping("/validate-quality/{revisionId}")
    public ResponseEntity<QualityReportDto> validateQuality(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        List<Map<String, Object>> openItems = parseOpenItems(revision.getOpenItems());
        return ResponseEntity.ok(aiService.validateQuality(fields, openItems));
    }

    @PostMapping("/executive-summary/{revisionId}")
    public ResponseEntity<ExecutiveSummaryDto> executiveSummary(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        List<Map<String, Object>> openItems = parseOpenItems(revision.getOpenItems());
        return ResponseEntity.ok(aiService.generateExecutiveSummary(fields, openItems));
    }

    @PostMapping("/transcribe/{revisionId}")
    public ResponseEntity<TranscriptionResponseDto> transcribe(@PathVariable UUID revisionId,
                                                               @RequestBody Map<String, String> body) {
        UserEntity user = getCurrentUser();
        boolean canTranscribe = user.getRoles().contains(Role.BUSINESS) || user.getRoles().contains(Role.ADMIN);
        if (!canTranscribe) {
            throw new RuntimeException("Solo Business o Admin pueden cargar transcripciones");
        }
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        String transcription = body.getOrDefault("transcription", "");
        if (transcription.isBlank()) {
            throw new IllegalArgumentException("La transcripción no puede estar vacía");
        }
        return ResponseEntity.ok(aiService.extractFromTranscription(fields, transcription));
    }

    @PostMapping("/follow-up/{revisionId}")
    public ResponseEntity<FollowUpResponseDto> followUp(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.generateFollowUpQuestions(fields));
    }

    @PostMapping("/generate-solution/{revisionId}")
    public ResponseEntity<SolutionResponseDto> generateSolution(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.generateSolution(fields));
    }

    @PostMapping("/suggest-architecture/{revisionId}")
    public ResponseEntity<ArchitectureResponseDto> suggestArchitecture(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.suggestArchitecture(fields));
    }

    @PostMapping("/recommend-architecture-option/{revisionId}")
    public ResponseEntity<ArchitectureRecommendationResponse> recommendArchitectureOption(
            @PathVariable UUID revisionId,
            @Valid @RequestBody ArchitectureRecommendationRequest request) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.recommendArchitectureOption(request.questionKey(), request.selectedOption(), fields));
    }

    @PostMapping(value = "/analyze-architecture-image/{revisionId}", consumes = "multipart/form-data")
    public ResponseEntity<ProposedArchitectureDto> analyzeArchitectureImage(
            @PathVariable UUID revisionId,
            @RequestParam("image") MultipartFile image) throws IOException {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.analyzeArchitectureImage(image.getBytes(), fields));
    }

    @PostMapping("/generate-requirements/{revisionId}")
    public ResponseEntity<RequirementsResponseDto> generateRequirements(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.generateRequirements(fields));
    }

    @PostMapping("/generate-user-stories/{revisionId}")
    public ResponseEntity<UserStoriesResponseDto> generateUserStories(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.generateUserStoriesFromDiscovery(fields, revisionId));
    }

    @PostMapping("/generate-genesis/{revisionId}")
    public ResponseEntity<GenesisResponseDto> generateGenesis(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.generateGenesis(fields));
    }

    @PostMapping("/generate-openapi/{revisionId}")
    public ResponseEntity<OpenApiResponseDto> generateOpenApi(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.generateOpenApi(fields, revisionId));
    }

    @PostMapping("/generate-go-fabric/{revisionId}")
    public ResponseEntity<GoFabricPackageDto> generateGoFabric(@PathVariable UUID revisionId) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields = parseFields(revision.getFields());
        return ResponseEntity.ok(aiService.generateGoFabricPackage(fields, revisionId));
    }

    private UserEntity getCurrentUser() {
        return userRepository.findById(CurrentUserUtil.getCurrentUserId())
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
    }

    @SuppressWarnings("unchecked")
    private Map<String, String> parseFields(String fieldsJson) {
        try {
            return new com.fasterxml.jackson.databind.ObjectMapper().readValue(fieldsJson, Map.class);
        } catch (Exception e) {
            throw new RuntimeException("Error parseando campos de la revisión", e);
        }
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> parseOpenItems(String openItemsJson) {
        try {
            return new com.fasterxml.jackson.databind.ObjectMapper().readValue(openItemsJson, List.class);
        } catch (Exception e) {
            throw new RuntimeException("Error parseando ítems abiertos de la revisión", e);
        }
    }
}
