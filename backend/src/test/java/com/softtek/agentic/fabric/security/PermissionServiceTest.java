package com.softtek.agentic.fabric.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PermissionServiceTest {

    private final PermissionService service = new PermissionService();

    @Test
    void businessCanEditDiscovery() {
        Authentication auth = auth(Role.BUSINESS);
        assertTrue(service.canEditDiscovery(auth));
        assertFalse(service.canEditArchitecture(auth));
    }

    @Test
    void architectCanEditArchitectureAndTechnical() {
        Authentication auth = auth(Role.ARCHITECT);
        assertTrue(service.canEditArchitecture(auth));
        assertTrue(service.canEditTechnical(auth));
    }

    @Test
    void reviewerCanApprove() {
        Authentication auth = auth(Role.REVIEWER);
        assertTrue(service.canApprove(auth));
    }

    @Test
    void adminCanDoEverything() {
        Authentication auth = auth(Role.ADMIN);
        assertTrue(service.canEditDiscovery(auth));
        assertTrue(service.canEditArchitecture(auth));
        assertTrue(service.canEditTechnical(auth));
        assertTrue(service.canApprove(auth));
        assertTrue(service.canExport(auth));
        assertTrue(service.canAdminister(auth));
    }

    private Authentication auth(Role role) {
        return new UsernamePasswordAuthenticationToken(
                "user@softtek.demo",
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role.name()))
        );
    }
}
