package com.softtek.agentic.fabric.security;

public enum Role {
    BUSINESS("Business / TPO"),
    ARCHITECT("Solution Architect"),
    TECHNICAL("Developer / Technical"),
    REVIEWER("Reviewer / Approver"),
    ADMIN("Administrator");

    private final String displayName;

    Role(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
