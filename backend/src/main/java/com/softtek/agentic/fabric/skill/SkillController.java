package com.softtek.agentic.fabric.skill;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.entity.Revision;
import com.softtek.agentic.fabric.service.RevisionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/skills")
public class SkillController {

    private final SkillEngine skillEngine;
    private final RevisionService revisionService;
    private final ObjectMapper objectMapper;

    public SkillController(SkillEngine skillEngine, RevisionService revisionService, ObjectMapper objectMapper) {
        this.skillEngine = skillEngine;
        this.revisionService = revisionService;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/revision/{revisionId}/category/{category}")
    public ResponseEntity<Map<String, SkillResult>> runSkills(@PathVariable UUID revisionId,
                                                               @PathVariable SkillCategory category) {
        Revision revision = revisionService.getRevision(revisionId);
        Map<String, String> fields;
        try {
            fields = objectMapper.readValue(revision.getFields(), new com.fasterxml.jackson.core.type.TypeReference<>() {});
        } catch (Exception e) {
            fields = Map.of();
        }
        SkillContext context = new SkillContext(
                revision.getInitiative().getProject().getId(),
                revision.getInitiative().getId(),
                revisionId,
                fields,
                Map.of(),
                Map.of()
        );
        return ResponseEntity.ok(skillEngine.runCategory(category, context));
    }
}
