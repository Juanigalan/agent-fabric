package com.softtek.agentic.fabric.dto.ai;

import java.util.List;

public record FollowUpResponseDto(
    List<FollowUpQuestion> questions
) {
    public record FollowUpQuestion(
        String field,
        String question,
        String hint
    ) {}
}
