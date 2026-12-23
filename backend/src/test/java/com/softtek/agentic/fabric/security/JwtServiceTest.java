package com.softtek.agentic.fabric.security;

import com.softtek.agentic.fabric.entity.Organization;
import com.softtek.agentic.fabric.entity.UserEntity;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    @Test
    void shouldGenerateAndValidateToken() {
        JwtProperties props = new JwtProperties();
        props.setSecret("test-secret-key-must-be-at-least-32-characters-long");
        props.setExpirationMs(3600000L);
        props.setIssuer("test-issuer");
        props.setAudience("test-audience");

        JwtService service = new JwtService(props);

        Organization org = Organization.builder()
                .id(UUID.randomUUID())
                .name("Test Org")
                .slug("test-org")
                .build();

        UserEntity user = UserEntity.builder()
                .id(UUID.randomUUID())
                .email("test@softtek.demo")
                .fullName("Test User")
                .organization(org)
                .roles(Set.of(Role.BUSINESS))
                .build();

        String token = service.generateToken(user);
        assertNotNull(token);

        Jws<Claims> claims = service.validateToken(token);
        assertEquals("test@softtek.demo", claims.getPayload().get("email", String.class));
        assertEquals(user.getId().toString(), claims.getPayload().get("userId", String.class));
    }
}
