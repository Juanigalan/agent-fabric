package com.softtek.agentic.fabric.auth;

import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.UserRepository;
import com.softtek.agentic.fabric.security.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final JwtService jwtService;

    public AuthController(UserRepository userRepository, JwtService jwtService) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        Optional<UserEntity> userOpt = userRepository.findByEmail(request.email());
        if (userOpt.isEmpty() || !Boolean.TRUE.equals(userOpt.get().getActive())) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        UserEntity user = userOpt.get();
        String token = jwtService.generateToken(user);

        return ResponseEntity.ok(Map.of(
            "token", token,
            "user", Map.of(
                "id", user.getId(),
                "email", user.getEmail(),
                "fullName", user.getFullName(),
                "roles", user.getRoles(),
                "organizationId", user.getOrganization().getId()
            )
        ));
    }

    public record LoginRequest(String email) {}
}
