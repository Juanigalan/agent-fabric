package com.softtek.agentic.fabric.dto;

import com.softtek.agentic.fabric.entity.Approval;
import jakarta.validation.constraints.NotNull;

public record ApprovalRequest(
        @NotNull Approval.Decision decision,
        String comment
) {
}
