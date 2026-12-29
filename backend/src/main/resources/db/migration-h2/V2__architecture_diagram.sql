-- Equivalente H2 de db/migration/V2__architecture_diagram.sql (solo perfil dev).

CREATE TABLE IF NOT EXISTS architecture_diagram (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL DEFAULT 'Arquitectura',
    description VARCHAR(2000),
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS architecture_node (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    diagram_id UUID NOT NULL REFERENCES architecture_diagram(id) ON DELETE CASCADE,
    node_id VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(2000),
    type VARCHAR(50) NOT NULL DEFAULT 'SERVICE',
    responsibilities VARCHAR(2000),
    position_x DOUBLE PRECISION,
    position_y DOUBLE PRECISION,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    justification VARCHAR(2000),
    source_field VARCHAR(1000),
    approved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS architecture_edge (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    diagram_id UUID NOT NULL REFERENCES architecture_diagram(id) ON DELETE CASCADE,
    edge_id VARCHAR(255) NOT NULL,
    source_node_id VARCHAR(255) NOT NULL,
    target_node_id VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'SYNC',
    label VARCHAR(255),
    compatibility_warnings VARCHAR(1000),
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT'
);
