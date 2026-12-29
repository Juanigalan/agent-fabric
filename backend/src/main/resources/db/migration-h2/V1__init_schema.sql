-- Equivalente H2 de db/migration/V1__init_schema.sql (solo perfil dev / prueba Cloud Run).
-- Diferencias: RANDOM_UUID() en lugar de uuid_generate_v4(), JSON en lugar de JSONB,
-- TIMESTAMP WITH TIME ZONE en lugar de TIMESTAMPTZ. app_user no tiene columna roles:
-- los roles se guardan en app_user_role (ver V4), como espera UserEntity.

CREATE TABLE organization (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    settings JSON,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE app_user (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organization(id),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE project (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organization(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    template_key VARCHAR(100),
    settings JSON,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (organization_id, name)
);

CREATE TABLE initiative (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES project(id),
    code VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    current_revision INTEGER NOT NULL DEFAULT 0,
    created_by UUID NOT NULL REFERENCES app_user(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE revision (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    initiative_id UUID NOT NULL REFERENCES initiative(id),
    revision_number INTEGER NOT NULL,
    state VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    fields JSON NOT NULL DEFAULT '{}',
    open_items JSON NOT NULL DEFAULT '[]',
    approvals JSON NOT NULL DEFAULT '[]',
    created_by UUID NOT NULL REFERENCES app_user(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (initiative_id, revision_number)
);

CREATE TABLE approval (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id),
    role VARCHAR(50) NOT NULL,
    user_id UUID NOT NULL REFERENCES app_user(id),
    decision VARCHAR(50) NOT NULL,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (revision_id, role, user_id)
);

CREATE TABLE ai_suggestion (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id),
    provider VARCHAR(50) NOT NULL,
    model VARCHAR(100) NOT NULL,
    kind VARCHAR(50) NOT NULL,
    field VARCHAR(100),
    fragment TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    metadata JSON,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_log (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    initiative_id UUID REFERENCES initiative(id),
    revision_id UUID REFERENCES revision(id),
    user_id UUID REFERENCES app_user(id),
    action VARCHAR(100) NOT NULL,
    payload JSON,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_app_user_org ON app_user(organization_id);
CREATE INDEX idx_project_org ON project(organization_id);
CREATE INDEX idx_initiative_project ON initiative(project_id);
CREATE INDEX idx_revision_initiative ON revision(initiative_id);
CREATE INDEX idx_approval_revision ON approval(revision_id);
CREATE INDEX idx_ai_suggestion_revision ON ai_suggestion(revision_id);
CREATE INDEX idx_audit_initiative ON audit_log(initiative_id);
