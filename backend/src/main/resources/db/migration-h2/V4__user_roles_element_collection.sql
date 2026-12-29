-- Solo H2 (perfil dev): tabla que UserEntity espera para Set<Role> (@ElementCollection).
-- En PostgreSQL esta tabla debe existir por separado; no se toca aquí.

CREATE TABLE app_user_role (
    user_id UUID NOT NULL REFERENCES app_user(id),
    role VARCHAR(50) NOT NULL,
    PRIMARY KEY (user_id, role)
);
