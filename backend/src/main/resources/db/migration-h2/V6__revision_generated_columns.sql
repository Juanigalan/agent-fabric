-- Equivalente H2 (solo perfil dev). La entidad Revision mapea estas columnas generated_*,
-- que no aparecen en db/migration (PostgreSQL). No se modifica PostgreSQL.

ALTER TABLE revision ADD COLUMN IF NOT EXISTS generated_user_stories JSON NOT NULL DEFAULT '[]';
ALTER TABLE revision ADD COLUMN IF NOT EXISTS generated_backlog JSON NOT NULL DEFAULT '{}';
ALTER TABLE revision ADD COLUMN IF NOT EXISTS generated_open_api JSON NOT NULL DEFAULT '{}';
ALTER TABLE revision ADD COLUMN IF NOT EXISTS generated_scaffold JSON NOT NULL DEFAULT '{}';
