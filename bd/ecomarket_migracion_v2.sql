-- =============================================================
-- ECOMARKET - MIGRACION V2
-- Para bases creadas con la version anterior de ecomarket_script_final.sql.
-- Es idempotente: se puede ejecutar mas de una vez sin perder datos.
-- Una base nueva no la necesita: ecomarket_script_final.sql ya incluye estos cambios.
-- =============================================================

-- 1. Foto de perfil guardada en la base (data URL JPEG/PNG/WebP reducida a 256 px).
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS foto_perfil TEXT;

-- 2. Resenas y calificaciones (1 a 5 estrellas) de establecimientos y publicaciones.
CREATE TABLE IF NOT EXISTS resenas (
    resena_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(usuario_id) ON DELETE CASCADE,
    establecimiento_id INTEGER
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    publicacion_id INTEGER
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    calificacion SMALLINT NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
    comentario TEXT,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (
        (establecimiento_id IS NOT NULL AND publicacion_id IS NULL)
        OR
        (establecimiento_id IS NULL AND publicacion_id IS NOT NULL)
    )
);

-- Una sola resena por usuario y elemento; los indices unicos parciales
-- tambien sirven para listar las resenas de cada elemento.
CREATE UNIQUE INDEX IF NOT EXISTS uq_resena_usuario_establecimiento
    ON resenas(establecimiento_id, usuario_id)
    WHERE establecimiento_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_resena_usuario_publicacion
    ON resenas(publicacion_id, usuario_id)
    WHERE publicacion_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_resenas_usuario
    ON resenas(usuario_id);

-- 3. Planes de comida semanales generados por IA o por reglas locales.
--    contenido guarda el plan como JSON (dias -> comidas -> publicacion).
CREATE TABLE IF NOT EXISTS planes_comida (
    plan_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(usuario_id) ON DELETE CASCADE,
    semana_inicio DATE NOT NULL,
    contenido TEXT NOT NULL,
    origen VARCHAR(10) NOT NULL CHECK (origen IN ('ia', 'reglas')),
    fecha_generacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_planes_usuario_fecha
    ON planes_comida(usuario_id, fecha_generacion);

-- 4. Indices para las consultas nuevas (horarios por establecimiento y
--    restricciones / preferencias por usuario ya estan cubiertos por sus claves).
CREATE INDEX IF NOT EXISTS idx_publicacion_alergeno_alergeno
    ON publicacion_alergeno(alergeno_id);
