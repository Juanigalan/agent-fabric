package com.softtek.agentic.fabric.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;

@Service
public class PermissionService {

    public boolean canEditDiscovery(Authentication authentication) {
        return hasAnyRole(authentication, Role.BUSINESS, Role.ADMIN);
    }

    public boolean canEditArchitecture(Authentication authentication) {
        return hasAnyRole(authentication, Role.ARCHITECT, Role.ADMIN);
    }

    public boolean canEditTechnical(Authentication authentication) {
        return hasAnyRole(authentication, Role.TECHNICAL, Role.ARCHITECT, Role.ADMIN);
    }

    public boolean canApprove(Authentication authentication) {
        return hasAnyRole(authentication, Role.REVIEWER, Role.ADMIN);
    }

    public boolean canExport(Authentication authentication) {
        return hasAnyRole(authentication, Role.BUSINESS, Role.ARCHITECT, Role.REVIEWER, Role.ADMIN);
    }

    public boolean canAdminister(Authentication authentication) {
        return hasAnyRole(authentication, Role.ADMIN);
    }

    private boolean hasAnyRole(Authentication authentication, Role... roles) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        for (Role role : roles) {
            if (authentication.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_" + role.name()))) {
                return true;
            }
        }
        return false;
    }
}
