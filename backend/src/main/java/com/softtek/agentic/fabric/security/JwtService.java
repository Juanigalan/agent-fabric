package com.softtek.agentic.fabric.security;

import com.softtek.agentic.fabric.entity.UserEntity;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class JwtService {

    private final JwtProperties properties;

    public JwtService(JwtProperties properties) {
        this.properties = properties;
    }

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(properties.getSecret().getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(UserEntity user) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("userId", user.getId().toString());
        claims.put("email", user.getEmail());
        claims.put("fullName", user.getFullName());
        claims.put("organizationId", user.getOrganization().getId().toString());
        claims.put("roles", user.getRoles().stream().map(Enum::name).toList());

        Instant now = Instant.now();
        Instant expiration = now.plusMillis(properties.getExpirationMs());

        return Jwts.builder()
                .claims(claims)
                .subject(user.getId().toString())
                .issuer(properties.getIssuer())
                .audience().add(properties.getAudience()).and()
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiration))
                .signWith(getSigningKey(), Jwts.SIG.HS256)
                .compact();
    }

    public Jws<Claims> validateToken(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .requireIssuer(properties.getIssuer())
                .requireAudience(properties.getAudience())
                .build()
                .parseSignedClaims(token);
    }

    public UUID extractUserId(String token) {
        Claims claims = validateToken(token).getPayload();
        return UUID.fromString(claims.getSubject());
    }

    public String extractEmail(String token) {
        Claims claims = validateToken(token).getPayload();
        return claims.get("email", String.class);
    }

    public UUID extractOrganizationId(String token) {
        Claims claims = validateToken(token).getPayload();
        return UUID.fromString(claims.get("organizationId", String.class));
    }
}
