package com.softtek.agentic.fabric.auth;

import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.repository.UserRepository;
import com.softtek.agentic.fabric.security.PermissionService;
import com.softtek.agentic.fabric.security.Role;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserRepository userRepository;
    private final PermissionService permissionService;

    public UserController(UserRepository userRepository, PermissionService permissionService) {
        this.userRepository = userRepository;
        this.permissionService = permissionService;
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        UserEntity user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        return ResponseEntity.ok(Map.of(
            "id", user.getId(),
            "email", user.getEmail(),
            "fullName", user.getFullName(),
            "roles", user.getRoles().stream().map(Role::name).collect(Collectors.toList()),
            "permissions", Map.of(
                "discovery", permissionService.canEditDiscovery(authentication),
                "architecture", permissionService.canEditArchitecture(authentication),
                "technical", permissionService.canEditTechnical(authentication),
                "approve", permissionService.canApprove(authentication),
                "export", permissionService.canExport(authentication),
                "admin", permissionService.canAdminister(authentication)
            )
        ));
    }
}
