-- Equivalente H2 de db/migration/V3__domain_enrichment.sql (solo perfil dev).

CREATE TABLE decision_log (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id) ON DELETE CASCADE,
    decision_code VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    detail TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    blocking BOOLEAN NOT NULL DEFAULT FALSE,
    source VARCHAR(50) NOT NULL,
    source_id VARCHAR(255),
    owner VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (revision_id, decision_code)
);

CREATE TABLE trace_link (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id) ON DELETE CASCADE,
    source_type VARCHAR(50) NOT NULL,
    source_id VARCHAR(255) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id VARCHAR(255) NOT NULL,
    link_type VARCHAR(50) NOT NULL DEFAULT 'DERIVES',
    status VARCHAR(50) NOT NULL DEFAULT 'VALID',
    justification TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE genesis_design (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id) ON DELETE CASCADE,
    deployment VARCHAR(50),
    cloud_provider VARCHAR(50),
    users_channel VARCHAR(50),
    integration_profile VARCHAR(50),
    data_type VARCHAR(50),
    security_profile VARCHAR(50),
    patterns JSON NOT NULL DEFAULT '{}',
    infrastructure JSON NOT NULL DEFAULT '{}',
    security JSON NOT NULL DEFAULT '{}',
    integrations JSON NOT NULL DEFAULT '[]',
    summary TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (revision_id)
);

CREATE TABLE business_model_canvas (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id) ON DELETE CASCADE,
    customer_segments TEXT,
    value_propositions TEXT,
    channels TEXT,
    customer_relationships TEXT,
    revenue_streams TEXT,
    key_resources TEXT,
    key_activities TEXT,
    key_partnerships TEXT,
    cost_structure TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (revision_id)
);

CREATE TABLE requirement_catalog (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id) ON DELETE CASCADE,
    catalog JSON NOT NULL DEFAULT '{"epics": []}',
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (revision_id)
);

CREATE INDEX idx_decision_revision ON decision_log(revision_id);
CREATE INDEX idx_trace_revision ON trace_link(revision_id);
CREATE INDEX idx_trace_source ON trace_link(source_type, source_id);
CREATE INDEX idx_trace_target ON trace_link(target_type, target_id);
CREATE INDEX idx_genesis_revision ON genesis_design(revision_id);
CREATE INDEX idx_bmc_revision ON business_model_canvas(revision_id);
CREATE INDEX idx_requirement_revision ON requirement_catalog(revision_id);
