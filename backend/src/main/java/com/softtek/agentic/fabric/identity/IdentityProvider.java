package com.softtek.agentic.fabric.identity;

import com.softtek.agentic.fabric.entity.UserEntity;
import com.softtek.agentic.fabric.security.Role;
import jakarta.servlet.http.HttpServletRequest;

import java.util.Optional;
import java.util.Set;

public interface IdentityProvider {

    String getName();

    boolean isEnabled();

    Optional<AuthenticatedUser> authenticate(HttpServletRequest request);

    record AuthenticatedUser(String externalId, String email, String fullName, Set<Role> roles) {
        public UserEntity toUserEntity() {
            UserEntity user = new UserEntity();
            user.setEmail(email);
            user.setFullName(fullName);
            user.setRoles(roles);
            return user;
        }
    }
}
