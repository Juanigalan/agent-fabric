package com.softtek.agentic.fabric.identity;

import com.softtek.agentic.fabric.security.JwtService;
import com.softtek.agentic.fabric.security.Role;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.Set;

@Component
public class JwtIdentityProvider implements IdentityProvider {

    private final JwtService jwtService;

    public JwtIdentityProvider(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    public String getName() {
        return "jwt";
    }

    @Override
    public boolean isEnabled() {
        return true;
    }

    @Override
    public Optional<AuthenticatedUser> authenticate(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            return Optional.empty();
        }
        String token = header.substring(7);
        try {
            jwtService.validateToken(token);
            String email = jwtService.extractEmail(token);
            return Optional.of(new AuthenticatedUser(email, email, email, Set.of(Role.BUSINESS)));
        } catch (Exception e) {
            return Optional.empty();
        }
    }
}
