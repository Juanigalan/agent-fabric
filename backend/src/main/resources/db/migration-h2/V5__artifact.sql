-- Equivalente H2 de la tabla artifact usada por la entidad Artifact (solo perfil dev).
-- En db/migration (PostgreSQL) esta tabla no existe; no se modifica aquí.

CREATE TABLE IF NOT EXISTS artifact (
    id UUID DEFAULT RANDOM_UUID() PRIMARY KEY,
    revision_id UUID NOT NULL REFERENCES revision(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    summary VARCHAR(500),
    content TEXT NOT NULL DEFAULT '{}',
    source VARCHAR(100),
    source_type VARCHAR(50),
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    version INTEGER NOT NULL DEFAULT 1,
    previous_artifact_id UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
