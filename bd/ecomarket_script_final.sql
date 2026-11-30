-- =============================================================
-- ECOMARKET - MODELO RELACIONAL FINAL
-- PostgreSQL 13+
-- 23 tablas | Angular + TypeScript | Backend Java Spring Boot
-- Incluye mapa, recomendaciones IA, sugerencias de etiquetas IA,
-- resenas con estrellas y planes de comida semanales (v2).
-- Ejecutar en una base de datos vacia.
-- =============================================================

-- 1. ACCESO Y COMUNIDAD

CREATE TABLE usuarios (
    usuario_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100),
    correo VARCHAR(150) NOT NULL UNIQUE,
    contrasena_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL
        CHECK (rol IN ('consumidor', 'comerciante', 'restaurante', 'administrador')),
    estado VARCHAR(20) NOT NULL DEFAULT 'activo'
        CHECK (estado IN ('pendiente', 'activo', 'suspendido')),
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- Foto de perfil reducida (data URL JPEG/PNG/WebP de 256 px).
    foto_perfil TEXT
);

-- Tokens para verificacion de correo y recuperacion de contrasena.
-- Guardar el hash del token, nunca el token original.
CREATE TABLE tokens_acceso (
    token_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(usuario_id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    tipo VARCHAR(20) NOT NULL
        CHECK (tipo IN ('verificacion', 'recuperacion')),
    fecha_expiracion TIMESTAMP NOT NULL,
    usado BOOLEAN NOT NULL DEFAULT FALSE
);

-- 2. NEGOCIOS Y UBICACION

CREATE TABLE categorias (
    categoria_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    ambito VARCHAR(20) NOT NULL
        CHECK (ambito IN ('establecimiento', 'producto', 'plato')),
    UNIQUE (nombre, ambito)
);

CREATE TABLE establecimientos (
    establecimiento_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    propietario_id INTEGER NOT NULL REFERENCES usuarios(usuario_id),
    categoria_id INTEGER NOT NULL REFERENCES categorias(categoria_id),
    tipo VARCHAR(20) NOT NULL
        CHECK (tipo IN ('comercio', 'restaurante')),
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    direccion VARCHAR(200) NOT NULL,
    distrito VARCHAR(80),
    -- Coordenadas usadas por el mapa interactivo.
    latitud DECIMAL(10,7),
    longitud DECIMAL(10,7),
    telefono VARCHAR(30),
    correo_contacto VARCHAR(150),
    rango_precio SMALLINT CHECK (rango_precio BETWEEN 1 AND 3),
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'activo', 'rechazado')),
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (latitud IS NULL OR latitud BETWEEN -90 AND 90),
    CHECK (longitud IS NULL OR longitud BETWEEN -180 AND 180),
    CHECK ((latitud IS NULL) = (longitud IS NULL))
);

CREATE TABLE horarios (
    horario_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    establecimiento_id INTEGER NOT NULL
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    dia_semana SMALLINT NOT NULL CHECK (dia_semana BETWEEN 1 AND 7),
    hora_apertura TIME NOT NULL,
    hora_cierre TIME NOT NULL,
    UNIQUE (establecimiento_id, dia_semana),
    CHECK (hora_cierre > hora_apertura)
);

-- Registro de la solicitud y decision administrativa.
CREATE TABLE solicitudes_establecimiento (
    solicitud_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    establecimiento_id INTEGER NOT NULL
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    administrador_id INTEGER REFERENCES usuarios(usuario_id),
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'cambios', 'aprobada', 'rechazada')),
    observaciones TEXT,
    fecha_solicitud TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_revision TIMESTAMP
);

-- 3. CATALOGO, PUBLICACIONES, IMAGENES Y MENUS

CREATE TABLE publicaciones (
    publicacion_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    establecimiento_id INTEGER NOT NULL
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    categoria_id INTEGER NOT NULL REFERENCES categorias(categoria_id),
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    ingredientes TEXT,
    presentacion VARCHAR(80),
    precio DECIMAL(10,2) CHECK (precio IS NULL OR precio >= 0),
    disponible BOOLEAN NOT NULL DEFAULT TRUE,
    estado VARCHAR(20) NOT NULL DEFAULT 'borrador'
        CHECK (estado IN ('borrador', 'publicada', 'oculta', 'archivada')),
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Informacion nutricional opcional.
    base_nutricional VARCHAR(20)
        CHECK (base_nutricional IS NULL OR base_nutricional IN ('porcion', '100g', '100ml')),
    calorias DECIMAL(8,2) CHECK (calorias IS NULL OR calorias >= 0),
    proteinas DECIMAL(8,2) CHECK (proteinas IS NULL OR proteinas >= 0),
    carbohidratos DECIMAL(8,2) CHECK (carbohidratos IS NULL OR carbohidratos >= 0),
    azucares DECIMAL(8,2) CHECK (azucares IS NULL OR azucares >= 0),
    grasas DECIMAL(8,2) CHECK (grasas IS NULL OR grasas >= 0),
    fibra DECIMAL(8,2) CHECK (fibra IS NULL OR fibra >= 0),
    sodio DECIMAL(8,2) CHECK (sodio IS NULL OR sodio >= 0)
);

-- Una imagen pertenece a un establecimiento o a una publicacion.
CREATE TABLE imagenes (
    imagen_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    establecimiento_id INTEGER
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    publicacion_id INTEGER
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    es_principal BOOLEAN NOT NULL DEFAULT FALSE,
    CHECK (
        (establecimiento_id IS NOT NULL AND publicacion_id IS NULL)
        OR
        (establecimiento_id IS NULL AND publicacion_id IS NOT NULL)
    )
);

CREATE TABLE menus (
    menu_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    establecimiento_id INTEGER NOT NULL
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    nombre VARCHAR(120) NOT NULL,
    descripcion TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo'
        CHECK (estado IN ('borrador', 'activo', 'archivado'))
);

-- Relacion N:M entre menus y publicaciones.
CREATE TABLE menu_platos (
    menu_id INTEGER NOT NULL REFERENCES menus(menu_id) ON DELETE CASCADE,
    publicacion_id INTEGER NOT NULL
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    PRIMARY KEY (menu_id, publicacion_id)
);

-- 4. ETIQUETAS Y ALERGENOS

CREATE TABLE etiquetas (
    etiqueta_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    descripcion TEXT,
    ambito VARCHAR(20) NOT NULL
        CHECK (ambito IN ('publicacion', 'establecimiento', 'ambos')),
    activa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE alergenos (
    alergeno_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE
);

-- Las etiquetas propuestas por IA quedan sugeridas hasta su revision.
CREATE TABLE publicacion_etiqueta (
    publicacion_id INTEGER NOT NULL
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    etiqueta_id INTEGER NOT NULL REFERENCES etiquetas(etiqueta_id),
    estado VARCHAR(20) NOT NULL DEFAULT 'confirmada'
        CHECK (estado IN ('sugerida', 'confirmada', 'rechazada')),
    origen VARCHAR(15) NOT NULL DEFAULT 'comerciante'
        CHECK (origen IN ('ia', 'comerciante', 'administrador')),
    PRIMARY KEY (publicacion_id, etiqueta_id)
);

CREATE TABLE establecimiento_etiqueta (
    establecimiento_id INTEGER NOT NULL
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    etiqueta_id INTEGER NOT NULL REFERENCES etiquetas(etiqueta_id),
    PRIMARY KEY (establecimiento_id, etiqueta_id)
);

CREATE TABLE publicacion_alergeno (
    publicacion_id INTEGER NOT NULL
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    alergeno_id INTEGER NOT NULL REFERENCES alergenos(alergeno_id),
    relacion VARCHAR(20) NOT NULL
        CHECK (relacion IN ('contiene', 'puede_contener')),
    PRIMARY KEY (publicacion_id, alergeno_id)
);

-- 5. PREFERENCIAS, RESTRICCIONES Y FAVORITOS

CREATE TABLE preferencias_usuario (
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(usuario_id) ON DELETE CASCADE,
    etiqueta_id INTEGER NOT NULL
        REFERENCES etiquetas(etiqueta_id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, etiqueta_id)
);

CREATE TABLE restricciones_usuario (
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(usuario_id) ON DELETE CASCADE,
    alergeno_id INTEGER NOT NULL REFERENCES alergenos(alergeno_id),
    tipo VARCHAR(20) NOT NULL
        CHECK (tipo IN ('alergia', 'intolerancia')),
    PRIMARY KEY (usuario_id, alergeno_id)
);

-- Un favorito puede ser una publicacion o un establecimiento.
CREATE TABLE favoritos (
    favorito_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(usuario_id) ON DELETE CASCADE,
    publicacion_id INTEGER
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    establecimiento_id INTEGER
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    fecha_guardado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (
        (publicacion_id IS NOT NULL AND establecimiento_id IS NULL)
        OR
        (publicacion_id IS NULL AND establecimiento_id IS NOT NULL)
    )
);

CREATE UNIQUE INDEX uq_favorito_usuario_publicacion
    ON favoritos(usuario_id, publicacion_id)
    WHERE publicacion_id IS NOT NULL;

CREATE UNIQUE INDEX uq_favorito_usuario_establecimiento
    ON favoritos(usuario_id, establecimiento_id)
    WHERE establecimiento_id IS NOT NULL;

-- 6. CONFIANZA, ESTADISTICAS Y RECOMENDACIONES IA

CREATE TABLE reportes (
    reporte_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    publicacion_id INTEGER NOT NULL
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    usuario_id INTEGER REFERENCES usuarios(usuario_id) ON DELETE SET NULL,
    motivo VARCHAR(30) NOT NULL
        CHECK (motivo IN ('alergenos', 'ingredientes', 'etiqueta', 'imagen', 'descripcion', 'otro')),
    descripcion TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'abierto'
        CHECK (estado IN ('abierto', 'en_revision', 'resuelto', 'descartado')),
    administrador_id INTEGER REFERENCES usuarios(usuario_id),
    accion VARCHAR(30)
        CHECK (accion IS NULL OR accion IN ('pedir_correccion', 'descartar', 'ocultar')),
    comentario_administrador TEXT,
    fecha_reporte TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_revision TIMESTAMP
);

-- Registra visitas a establecimientos o publicaciones.
-- usuario_id NULL permite contar visitas anonimas.
CREATE TABLE eventos_vista (
    evento_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(usuario_id) ON DELETE SET NULL,
    establecimiento_id INTEGER
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    publicacion_id INTEGER
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    origen VARCHAR(20)
        CHECK (origen IS NULL OR origen IN ('busqueda', 'mapa', 'recomendado', 'directo')),
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (
        (establecimiento_id IS NOT NULL AND publicacion_id IS NULL)
        OR
        (establecimiento_id IS NULL AND publicacion_id IS NOT NULL)
    )
);

-- Historial de recomendaciones personalizadas generadas para usuarios.
CREATE TABLE recomendaciones_ia (
    recomendacion_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(usuario_id) ON DELETE CASCADE,
    publicacion_id INTEGER
        REFERENCES publicaciones(publicacion_id) ON DELETE CASCADE,
    establecimiento_id INTEGER
        REFERENCES establecimientos(establecimiento_id) ON DELETE CASCADE,
    motivo TEXT NOT NULL,
    puntuacion DECIMAL(4,3)
        CHECK (puntuacion IS NULL OR puntuacion BETWEEN 0 AND 1),
    valoracion VARCHAR(15)
        CHECK (valoracion IS NULL OR valoracion IN ('util', 'no_util')),
    fecha_generacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (
        (publicacion_id IS NOT NULL AND establecimiento_id IS NULL)
        OR
        (publicacion_id IS NULL AND establecimiento_id IS NOT NULL)
    )
);

-- 7. RESENAS, CALIFICACIONES Y PLANES DE COMIDA (v2)

-- Resenas y calificaciones (1 a 5 estrellas) de establecimientos y publicaciones.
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

-- Planes de comida semanales generados por IA o por reglas locales.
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

-- Busqueda de publicaciones por alergeno (filtros y alertas).
CREATE INDEX IF NOT EXISTS idx_publicacion_alergeno_alergeno
    ON publicacion_alergeno(alergeno_id);

-- INDICES PARA CONSULTAS FRECUENTES

CREATE INDEX idx_establecimientos_distrito
    ON establecimientos(distrito);

CREATE INDEX idx_establecimientos_estado
    ON establecimientos(estado);

CREATE INDEX idx_establecimientos_coordenadas
    ON establecimientos(latitud, longitud);

CREATE INDEX idx_publicaciones_establecimiento
    ON publicaciones(establecimiento_id);

CREATE INDEX idx_publicaciones_categoria
    ON publicaciones(categoria_id);

CREATE INDEX idx_menus_establecimiento
    ON menus(establecimiento_id);

CREATE INDEX idx_favoritos_usuario
    ON favoritos(usuario_id);

CREATE INDEX idx_reportes_estado
    ON reportes(estado);

CREATE INDEX idx_eventos_fecha
    ON eventos_vista(fecha);

CREATE INDEX idx_eventos_establecimiento_fecha
    ON eventos_vista(establecimiento_id, fecha);

CREATE INDEX idx_eventos_publicacion_fecha
    ON eventos_vista(publicacion_id, fecha);

CREATE INDEX idx_recomendaciones_usuario_fecha
    ON recomendaciones_ia(usuario_id, fecha_generacion);

-- =============================================================
-- NOTAS DE IMPLEMENTACION
-- =============================================================
-- 1. La API debe comprobar que solo administradores aprueben negocios
--    y que solo se publiquen establecimientos aprobados.
-- 2. La API debe validar que las categorias correspondan al tipo de
--    establecimiento/publicacion y que los platos de un menu pertenezcan
--    al mismo restaurante. Estas reglas cruzan varias tablas.
-- 3. La API debe aplicar restricciones alimentarias antes de presentar
--    recomendaciones. La IA no debe certificar seguridad alimentaria.
-- 4. Para mapa y busqueda por radio, el backend calcula distancias usando
--    las coordenadas; una extension geoespacial puede agregarse mas adelante.
-- 5. horarios permite un intervalo por dia. Si se requieren turnos partidos,
--    debe ampliarse la clave unica para permitir varios intervalos diarios.
-- 6. Las recomendaciones se pueden generar en tiempo real; esta tabla
--    conserva el historial y permite registrar la valoracion del usuario.
-- 7. Las claves API de IA y credenciales de base de datos solo van en backend.
-- =============================================================
