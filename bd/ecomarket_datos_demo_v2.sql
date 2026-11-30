-- =============================================================
-- ECOMARKET - DATOS DE DEMOSTRACION V2 (opcional)
-- Ejecutar despues de ecomarket_datos_peru.sql y ecomarket_datos_demo.sql.
-- Agrega resenas de ejemplo y visitas de los ultimos 30 dias para que
-- los graficos de estadisticas tengan datos. Se puede ejecutar mas de una vez.
-- Son datos ficticios: no usar en produccion.
-- =============================================================

-- Consumidores de ejemplo, solo como autores de resenas (no tienen contrasena conocida).
INSERT INTO usuarios (nombre, apellidos, correo, contrasena_hash, rol, estado) VALUES
    ('Camila', 'Rojas', 'demo.camila@ecomarket.example', '$2b$10$o5eq3BZgwyiGgGT5YC5tkuEdRQaIWDD2YzovyQ7j6Xx9iRzMn8feO', 'consumidor', 'activo'),
    ('Diego', 'Huaman', 'demo.diego@ecomarket.example', '$2b$10$o5eq3BZgwyiGgGT5YC5tkuEdRQaIWDD2YzovyQ7j6Xx9iRzMn8feO', 'consumidor', 'activo'),
    ('Valeria', 'Soto', 'demo.valeria@ecomarket.example', '$2b$10$o5eq3BZgwyiGgGT5YC5tkuEdRQaIWDD2YzovyQ7j6Xx9iRzMn8feO', 'consumidor', 'activo')
ON CONFLICT (correo) DO NOTHING;

-- Resenas de establecimientos.
INSERT INTO resenas (usuario_id, establecimiento_id, calificacion, comentario, fecha)
SELECT u.usuario_id, e.establecimiento_id, d.calificacion, d.comentario,
       CURRENT_TIMESTAMP - (d.hace_dias || ' days')::INTERVAL
FROM (VALUES
    ('demo.camila@ecomarket.example', 'Restaurante Raiz', 5::SMALLINT, 'El bowl de quinoa es enorme y muy fresco.', 3),
    ('demo.diego@ecomarket.example', 'Restaurante Raiz', 4::SMALLINT, 'Buena atencion; a la hora punta hay que esperar.', 9),
    ('demo.valeria@ecomarket.example', 'Restaurante Raiz', 5::SMALLINT, 'Me explicaron que platos llevan frutos secos.', 15),
    ('demo.camila@ecomarket.example', 'Tienda Verde', 4::SMALLINT, 'Buena variedad de granolas sin azucar.', 6),
    ('demo.valeria@ecomarket.example', 'Tienda Verde', 3::SMALLINT, 'Precios un poco altos, pero productos de calidad.', 20),
    ('demo.diego@ecomarket.example', 'Central', 5::SMALLINT, 'Una experiencia unica con ingredientes andinos.', 12),
    ('demo.camila@ecomarket.example', 'Maido', 4::SMALLINT, 'El cebiche nikkei vale la visita.', 25),
    ('demo.diego@ecomarket.example', 'Mercado Local', 4::SMALLINT, 'Verduras frescas todos los sabados.', 4)
) AS d(correo, establecimiento, calificacion, comentario, hace_dias)
JOIN usuarios u ON u.correo = d.correo
JOIN establecimientos e ON e.nombre = d.establecimiento
ON CONFLICT DO NOTHING;

-- Resenas de publicaciones.
INSERT INTO resenas (usuario_id, publicacion_id, calificacion, comentario, fecha)
SELECT u.usuario_id, p.publicacion_id, d.calificacion, d.comentario,
       CURRENT_TIMESTAMP - (d.hace_dias || ' days')::INTERVAL
FROM (VALUES
    ('demo.camila@ecomarket.example', 'Granola integral', 5::SMALLINT, 'Crocante y poco dulce.', 2),
    ('demo.diego@ecomarket.example', 'Granola integral', 4::SMALLINT, NULL, 8),
    ('demo.valeria@ecomarket.example', 'Bowl de quinoa y vegetales', 5::SMALLINT, 'Llena bastante para el almuerzo.', 5),
    ('demo.diego@ecomarket.example', 'Yogur natural sin azucar', 3::SMALLINT, 'Algo acido para mi gusto.', 11)
) AS d(correo, publicacion, calificacion, comentario, hace_dias)
JOIN usuarios u ON u.correo = d.correo
JOIN publicaciones p ON p.nombre = d.publicacion
ON CONFLICT DO NOTHING;

-- Visitas simuladas de los ultimos 30 dias (solo si la tabla esta vacia).
-- La cantidad diaria varia de forma determinista con hashtext para que el grafico no sea plano.
INSERT INTO eventos_vista (publicacion_id, origen, fecha)
SELECT p.publicacion_id,
       (ARRAY['busqueda', 'mapa', 'recomendado', 'directo'])[1 + abs(hashtext(p.nombre || dia::TEXT || n::TEXT)) % 4],
       dia + make_interval(hours => 9 + abs(hashtext(p.nombre || n::TEXT)) % 12)
FROM publicaciones p
CROSS JOIN generate_series(CURRENT_DATE - 29, CURRENT_DATE, INTERVAL '1 day') AS dia
CROSS JOIN LATERAL generate_series(1, abs(hashtext(p.nombre || dia::TEXT)) % 4) AS n
WHERE p.estado = 'publicada'
  AND (SELECT count(*) FROM eventos_vista) = 0;

INSERT INTO eventos_vista (establecimiento_id, origen, fecha)
SELECT e.establecimiento_id,
       (ARRAY['busqueda', 'mapa', 'recomendado', 'directo'])[1 + abs(hashtext(e.nombre || dia::TEXT || n::TEXT)) % 4],
       dia + make_interval(hours => 10 + abs(hashtext(e.nombre || n::TEXT)) % 10)
FROM establecimientos e
CROSS JOIN generate_series(CURRENT_DATE - 29, CURRENT_DATE, INTERVAL '1 day') AS dia
CROSS JOIN LATERAL generate_series(1, 1 + abs(hashtext(e.nombre || dia::TEXT)) % 5) AS n
WHERE e.estado = 'activo'
  AND NOT EXISTS (SELECT 1 FROM eventos_vista WHERE establecimiento_id IS NOT NULL);

-- Horarios de ejemplo para que "abierto ahora" y la tabla semanal tengan datos.
-- Restaurantes: martes a sabado 12:00-23:00 y domingo 12:00-17:00 (algunos abren tambien el lunes).
-- Comercios: lunes a sabado 08:00-21:00 y domingo 09:00-14:00. No pisa horarios ya registrados.
INSERT INTO horarios (establecimiento_id, dia_semana, hora_apertura, hora_cierre)
SELECT e.establecimiento_id, d.dia,
       CASE WHEN e.tipo = 'restaurante' THEN TIME '12:00'
            WHEN d.dia = 7 THEN TIME '09:00' ELSE TIME '08:00' END,
       CASE WHEN e.tipo = 'restaurante' AND d.dia = 7 THEN TIME '17:00'
            WHEN e.tipo = 'restaurante' THEN TIME '23:00'
            WHEN d.dia = 7 THEN TIME '14:00' ELSE TIME '21:00' END
FROM establecimientos e
CROSS JOIN generate_series(1, 7) AS d(dia)
WHERE NOT (e.tipo = 'restaurante' AND d.dia = 1 AND abs(hashtext(e.nombre)) % 2 = 0)
  AND NOT EXISTS (SELECT 1 FROM horarios h WHERE h.establecimiento_id = e.establecimiento_id)
ON CONFLICT (establecimiento_id, dia_semana) DO NOTHING;
