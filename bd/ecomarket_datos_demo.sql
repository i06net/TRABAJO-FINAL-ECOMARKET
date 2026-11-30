-- Datos de demostracion para EcoMarket.
-- Inserta solo catalogos y registros de ejemplo; se puede ejecutar mas de una vez.
-- Los establecimientos se asocian a los primeros usuarios existentes de cada rol.

INSERT INTO categorias (nombre, ambito) VALUES
    ('Alimentacion saludable', 'establecimiento'),
    ('Mercado local', 'establecimiento'),
    ('Cocina saludable', 'establecimiento'),
    ('Cereales', 'producto'),
    ('Lacteos y alternativas', 'producto'),
    ('Frescos', 'producto'),
    ('Principales', 'plato'),
    ('Entrantes', 'plato'),
    ('Postres', 'plato')
ON CONFLICT (nombre, ambito) DO NOTHING;

INSERT INTO etiquetas (nombre, descripcion, ambito) VALUES
    ('Integral', 'Elaborado con cereales integrales.', 'ambos'),
    ('Vegano', 'Preparado sin ingredientes de origen animal.', 'ambos'),
    ('Vegetariano', 'No contiene carne ni pescado.', 'ambos'),
    ('Bajo en azucar', 'Contenido de azucar indicado por el establecimiento.', 'publicacion'),
    ('Sin gluten', 'El establecimiento declara no utilizar ingredientes con gluten.', 'publicacion'),
    ('Local', 'Elaborado o producido localmente.', 'ambos'),
    ('Fresco', 'Preparado con ingredientes frescos.', 'ambos'),
    ('Alto en proteinas', 'Contiene proteinas segun la informacion nutricional declarada.', 'publicacion')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO alergenos (nombre) VALUES
    ('Gluten'),
    ('Leche'),
    ('Frutos secos'),
    ('Sesamo')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO establecimientos (
    propietario_id, categoria_id, tipo, nombre, descripcion, direccion, distrito,
    latitud, longitud, telefono, correo_contacto, rango_precio, estado
)
SELECT propietario.usuario_id, categoria.categoria_id, datos.tipo, datos.nombre,
       datos.descripcion, datos.direccion, datos.distrito, datos.latitud, datos.longitud,
       datos.telefono, datos.correo_contacto, datos.rango_precio, 'activo'
FROM (VALUES
    ('comerciante', 'Alimentacion saludable', 'comercio', 'Tienda Verde',
     'Productos integrales y opciones veganas para una alimentacion consciente.',
     'Calle de la Huerta 18', 'Centro', -12.0464000::DECIMAL(10,7), -77.0428000::DECIMAL(10,7),
     '+51 900 111 101', 'hola@tiendaverde.example', 1::SMALLINT),
    ('comerciante', 'Mercado local', 'comercio', 'Mercado Local',
     'Alimentos frescos de productores locales para cuidar cada dia.',
     'Avenida Central 125', 'Centro', -12.0501000::DECIMAL(10,7), -77.0366000::DECIMAL(10,7),
     '+51 900 111 102', 'contacto@mercadolocal.example', 1::SMALLINT),
    ('restaurante', 'Cocina saludable', 'restaurante', 'Restaurante Raiz',
     'Ingredientes frescos, sabores de temporada y opciones vegetales.',
     'Calle del Mercado 24', 'Centro', -12.0435000::DECIMAL(10,7), -77.0352000::DECIMAL(10,7),
     '+51 900 222 201', 'hola@restauranteraiz.example', 2::SMALLINT),
    ('restaurante', 'Cocina saludable', 'restaurante', 'Cocina Fresca',
     'Cocina vegetal de temporada preparada al momento.',
     'Jiron de la Huerta 42', 'Centro', -12.0488000::DECIMAL(10,7), -77.0471000::DECIMAL(10,7),
     '+51 900 222 202', 'hola@cocinafresca.example', 2::SMALLINT)
) AS datos(rol, categoria, tipo, nombre, descripcion, direccion, distrito, latitud, longitud,
           telefono, correo_contacto, rango_precio)
JOIN LATERAL (
    SELECT usuario_id FROM usuarios
    WHERE usuarios.rol = datos.rol
    ORDER BY usuario_id
    LIMIT 1
) propietario ON TRUE
JOIN categorias categoria
  ON categoria.nombre = datos.categoria AND categoria.ambito = 'establecimiento'
WHERE NOT EXISTS (
    SELECT 1 FROM establecimientos existente
    WHERE existente.propietario_id = propietario.usuario_id
      AND existente.nombre = datos.nombre
);

UPDATE establecimientos
SET correo_contacto = 'hola@cocinafresca.example'
WHERE nombre = 'Cocina Fresca'
  AND correo_contacto = 'hola@cinafresca.example';

INSERT INTO imagenes (establecimiento_id, url, es_principal)
SELECT e.establecimiento_id, datos.url, TRUE
FROM (VALUES
    ('Tienda Verde', '/assets/1b4c4.png'),
    ('Mercado Local', '/assets/b5ef7.png'),
    ('Restaurante Raiz', '/assets/6ccb4.png'),
    ('Cocina Fresca', '/assets/6ccb4.png')
) AS datos(nombre, url)
JOIN establecimientos e ON e.nombre = datos.nombre
WHERE NOT EXISTS (
    SELECT 1 FROM imagenes i
    WHERE i.establecimiento_id = e.establecimiento_id AND i.url = datos.url
);

INSERT INTO publicaciones (
    establecimiento_id, categoria_id, nombre, descripcion, ingredientes, presentacion,
    precio, disponible, estado, base_nutricional, calorias, proteinas, carbohidratos,
    azucares, grasas, fibra, sodio
)
SELECT e.establecimiento_id, c.categoria_id, d.nombre, d.descripcion, d.ingredientes,
       d.presentacion, d.precio, TRUE, 'publicada', 'porcion', d.calorias, d.proteinas,
       d.carbohidratos, d.azucares, d.grasas, d.fibra, d.sodio
FROM (VALUES
    ('Tienda Verde', 'Cereales', 'Granola integral',
     'Granola horneada con avena y semillas, sin azucares anadidos.',
     'Avena integral, semillas de calabaza, chia, miel', '350 g', 4.50::DECIMAL(10,2),
     320::DECIMAL(8,2), 10::DECIMAL(8,2), 48::DECIMAL(8,2), 6::DECIMAL(8,2),
     8::DECIMAL(8,2), 7::DECIMAL(8,2), 90::DECIMAL(8,2)),
    ('Tienda Verde', 'Lacteos y alternativas', 'Yogur natural sin azucar',
     'Yogur natural cremoso, sin azucar anadida.',
     'Leche, cultivos lacticos', '200 g', 2.80::DECIMAL(10,2),
     130::DECIMAL(8,2), 9::DECIMAL(8,2), 10::DECIMAL(8,2), 5::DECIMAL(8,2),
     6::DECIMAL(8,2), 0::DECIMAL(8,2), 75::DECIMAL(8,2)),
    ('Mercado Local', 'Frescos', 'Canasta de verduras de temporada',
     'Seleccion semanal de verduras frescas de productores cercanos.',
     'Verduras de temporada', '1 kg', 6.20::DECIMAL(10,2),
     85::DECIMAL(8,2), 4::DECIMAL(8,2), 16::DECIMAL(8,2), 7::DECIMAL(8,2),
     1::DECIMAL(8,2), 5::DECIMAL(8,2), 35::DECIMAL(8,2)),
    ('Restaurante Raiz', 'Principales', 'Bowl de quinoa y vegetales',
     'Quinoa, vegetales asados, aguacate y aliño de limon.',
     'Quinoa, garbanzos, tomate, pepino, aguacate, limon', '1 porcion', 10.50::DECIMAL(10,2),
     420::DECIMAL(8,2), 16::DECIMAL(8,2), 58::DECIMAL(8,2), 8::DECIMAL(8,2),
     14::DECIMAL(8,2), 12::DECIMAL(8,2), 280::DECIMAL(8,2)),
    ('Restaurante Raiz', 'Entrantes', 'Ensalada de garbanzos',
     'Ensalada fresca con hierbas y vinagreta de citricos.',
     'Garbanzos, tomate, pepino, perejil, limon, aceite de oliva', '1 porcion', 8.50::DECIMAL(10,2),
     310::DECIMAL(8,2), 12::DECIMAL(8,2), 42::DECIMAL(8,2), 7::DECIMAL(8,2),
     10::DECIMAL(8,2), 11::DECIMAL(8,2), 190::DECIMAL(8,2)),
    ('Restaurante Raiz', 'Postres', 'Bowl de yogur y granola',
     'Yogur natural con granola crujiente y fruta de temporada.',
     'Yogur natural, avena, arandanos, fresas', '1 porcion', 9.00::DECIMAL(10,2),
     285::DECIMAL(8,2), 13::DECIMAL(8,2), 39::DECIMAL(8,2), 12::DECIMAL(8,2),
     8::DECIMAL(8,2), 5::DECIMAL(8,2), 110::DECIMAL(8,2)),
    ('Cocina Fresca', 'Principales', 'Plato de temporada',
     'Plato vegetal preparado al momento con ingredientes de temporada.',
     'Legumbres, vegetales de temporada, hierbas frescas', '1 porcion', 7.50::DECIMAL(10,2),
     365::DECIMAL(8,2), 15::DECIMAL(8,2), 50::DECIMAL(8,2), 9::DECIMAL(8,2),
     11::DECIMAL(8,2), 10::DECIMAL(8,2), 240::DECIMAL(8,2))
) AS d(establecimiento, categoria, nombre, descripcion, ingredientes, presentacion, precio,
       calorias, proteinas, carbohidratos, azucares, grasas, fibra, sodio)
JOIN establecimientos e ON e.nombre = d.establecimiento
JOIN categorias c ON c.nombre = d.categoria
    AND c.ambito = CASE WHEN e.tipo = 'restaurante' THEN 'plato' ELSE 'producto' END
WHERE NOT EXISTS (
    SELECT 1 FROM publicaciones p
    WHERE p.establecimiento_id = e.establecimiento_id AND p.nombre = d.nombre
);

INSERT INTO imagenes (publicacion_id, url, es_principal)
SELECT p.publicacion_id, d.url, TRUE
FROM (VALUES
    ('Granola integral', '/assets/9e565.png'),
    ('Yogur natural sin azucar', '/assets/d78d3.png'),
    ('Canasta de verduras de temporada', '/assets/d3772.png'),
    ('Bowl de quinoa y vegetales', '/assets/84c7d.png'),
    ('Ensalada de garbanzos', '/assets/d3772.png'),
    ('Bowl de yogur y granola', '/assets/d78d3.png'),
    ('Plato de temporada', '/assets/b5ef7.png')
) AS d(nombre, url)
JOIN publicaciones p ON p.nombre = d.nombre
WHERE NOT EXISTS (
    SELECT 1 FROM imagenes i
    WHERE i.publicacion_id = p.publicacion_id AND i.url = d.url
);

INSERT INTO publicacion_etiqueta (publicacion_id, etiqueta_id, estado, origen)
SELECT p.publicacion_id, e.etiqueta_id, 'confirmada', 'comerciante'
FROM (VALUES
    ('Granola integral', 'Integral'),
    ('Granola integral', 'Vegano'),
    ('Yogur natural sin azucar', 'Bajo en azucar'),
    ('Canasta de verduras de temporada', 'Local'),
    ('Canasta de verduras de temporada', 'Fresco'),
    ('Bowl de quinoa y vegetales', 'Vegano'),
    ('Bowl de quinoa y vegetales', 'Alto en proteinas'),
    ('Ensalada de garbanzos', 'Vegano'),
    ('Ensalada de garbanzos', 'Fresco'),
    ('Bowl de yogur y granola', 'Vegetariano'),
    ('Plato de temporada', 'Vegetariano'),
    ('Plato de temporada', 'Local')
) AS d(publicacion, etiqueta)
JOIN publicaciones p ON p.nombre = d.publicacion
JOIN etiquetas e ON e.nombre = d.etiqueta
WHERE NOT EXISTS (
    SELECT 1 FROM publicacion_etiqueta pe
    WHERE pe.publicacion_id = p.publicacion_id AND pe.etiqueta_id = e.etiqueta_id
);

INSERT INTO establecimiento_etiqueta (establecimiento_id, etiqueta_id)
SELECT e.establecimiento_id, t.etiqueta_id
FROM (VALUES
    ('Tienda Verde', 'Integral'),
    ('Tienda Verde', 'Vegano'),
    ('Tienda Verde', 'Local'),
    ('Mercado Local', 'Fresco'),
    ('Mercado Local', 'Local'),
    ('Restaurante Raiz', 'Vegetariano'),
    ('Restaurante Raiz', 'Vegano'),
    ('Cocina Fresca', 'Fresco'),
    ('Cocina Fresca', 'Vegetariano')
) AS d(establecimiento, etiqueta)
JOIN establecimientos e ON e.nombre = d.establecimiento
JOIN etiquetas t ON t.nombre = d.etiqueta
WHERE NOT EXISTS (
    SELECT 1 FROM establecimiento_etiqueta et
    WHERE et.establecimiento_id = e.establecimiento_id AND et.etiqueta_id = t.etiqueta_id
);

INSERT INTO publicacion_alergeno (publicacion_id, alergeno_id, relacion)
SELECT p.publicacion_id, a.alergeno_id, d.relacion
FROM (VALUES
    ('Granola integral', 'Gluten', 'contiene'),
    ('Yogur natural sin azucar', 'Leche', 'contiene'),
    ('Bowl de yogur y granola', 'Leche', 'contiene')
) AS d(publicacion, alergeno, relacion)
JOIN publicaciones p ON p.nombre = d.publicacion
JOIN alergenos a ON a.nombre = d.alergeno
WHERE NOT EXISTS (
    SELECT 1 FROM publicacion_alergeno pa
    WHERE pa.publicacion_id = p.publicacion_id AND pa.alergeno_id = a.alergeno_id
);

INSERT INTO reportes (publicacion_id, usuario_id, motivo, descripcion, estado)
SELECT p.publicacion_id, consumidor.usuario_id, datos.motivo, datos.descripcion, 'abierto'
FROM (VALUES
    ('Granola integral', 'etiqueta', 'Verificar que la etiqueta de azucares coincida con los ingredientes.'),
    ('Bowl de quinoa y vegetales', 'ingredientes', 'Confirmar si el aliño contiene algun alergeno.'),
    ('Yogur natural sin azucar', 'descripcion', 'La informacion de conservacion podria ser mas clara.')
) AS datos(publicacion, motivo, descripcion)
JOIN publicaciones p ON p.nombre = datos.publicacion
JOIN LATERAL (
    SELECT usuario_id
    FROM usuarios
    WHERE rol = 'consumidor'
    ORDER BY usuario_id
    LIMIT 1
) consumidor ON TRUE
WHERE NOT EXISTS (
    SELECT 1
    FROM reportes existente
    WHERE existente.publicacion_id = p.publicacion_id
      AND existente.motivo = datos.motivo
      AND existente.descripcion = datos.descripcion
);

INSERT INTO menus (establecimiento_id, nombre, descripcion, estado)
SELECT e.establecimiento_id, 'Carta de temporada',
       'Platos preparados con ingredientes frescos de temporada.', 'activo'
FROM establecimientos e
WHERE e.nombre = 'Restaurante Raiz'
  AND NOT EXISTS (
      SELECT 1 FROM menus m
      WHERE m.establecimiento_id = e.establecimiento_id AND m.nombre = 'Carta de temporada'
  );

INSERT INTO menu_platos (menu_id, publicacion_id)
SELECT m.menu_id, p.publicacion_id
FROM menus m
JOIN establecimientos e ON e.establecimiento_id = m.establecimiento_id
JOIN publicaciones p ON p.establecimiento_id = e.establecimiento_id
WHERE m.nombre = 'Carta de temporada'
  AND p.nombre IN ('Bowl de quinoa y vegetales', 'Ensalada de garbanzos', 'Bowl de yogur y granola')
  AND NOT EXISTS (
      SELECT 1 FROM menu_platos mp
      WHERE mp.menu_id = m.menu_id AND mp.publicacion_id = p.publicacion_id
  );

INSERT INTO horarios (establecimiento_id, dia_semana, hora_apertura, hora_cierre)
SELECT e.establecimiento_id, h.dia_semana, h.apertura::TIME, h.cierre::TIME
FROM (VALUES
    ('Tienda Verde', 1::SMALLINT, '09:00', '19:00'),
    ('Tienda Verde', 2::SMALLINT, '09:00', '19:00'),
    ('Tienda Verde', 3::SMALLINT, '09:00', '19:00'),
    ('Tienda Verde', 4::SMALLINT, '09:00', '19:00'),
    ('Tienda Verde', 5::SMALLINT, '09:00', '19:00'),
    ('Tienda Verde', 6::SMALLINT, '09:00', '18:00'),
    ('Restaurante Raiz', 1::SMALLINT, '12:00', '21:00'),
    ('Restaurante Raiz', 2::SMALLINT, '12:00', '21:00'),
    ('Restaurante Raiz', 3::SMALLINT, '12:00', '21:00'),
    ('Restaurante Raiz', 4::SMALLINT, '12:00', '21:00'),
    ('Restaurante Raiz', 5::SMALLINT, '12:00', '21:00'),
    ('Restaurante Raiz', 6::SMALLINT, '12:00', '21:00')
) AS h(nombre, dia_semana, apertura, cierre)
JOIN establecimientos e ON e.nombre = h.nombre
WHERE NOT EXISTS (
    SELECT 1 FROM horarios existente
    WHERE existente.establecimiento_id = e.establecimiento_id
      AND existente.dia_semana = h.dia_semana
);
