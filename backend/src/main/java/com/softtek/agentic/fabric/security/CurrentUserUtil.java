package com.softtek.agentic.fabric.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;

public class CurrentUserUtil {

    public static UserPrincipal getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("Not authenticated");
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof UserPrincipal userPrincipal) {
            return userPrincipal;
        }
        throw new RuntimeException("Invalid principal type");
    }

    public static UUID getCurrentUserId() {
        return getCurrentUser().id();
    }

    public static UUID getCurrentOrganizationId() {
        return getCurrentUser().organizationId();
    }
}
