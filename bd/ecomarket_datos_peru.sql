INSERT INTO usuarios (nombre, apellidos, correo, contrasena_hash, rol, estado) VALUES
    ('Demo', 'Restaurantes', 'demo.restaurante@ecomarket.example', '$2b$10$o5eq3BZgwyiGgGT5YC5tkuEdRQaIWDD2YzovyQ7j6Xx9iRzMn8feO', 'restaurante', 'activo'),
    ('Demo', 'Comerciante', 'demo.comerciante@ecomarket.example', '$2b$10$o5eq3BZgwyiGgGT5YC5tkuEdRQaIWDD2YzovyQ7j6Xx9iRzMn8feO', 'comerciante', 'activo')
ON CONFLICT (correo) DO NOTHING;

INSERT INTO categorias (nombre, ambito) VALUES
    ('Cocina peruana', 'establecimiento'),
    ('Ferias y mercados', 'establecimiento')
ON CONFLICT (nombre, ambito) DO NOTHING;

INSERT INTO establecimientos (
    propietario_id, categoria_id, tipo, nombre, descripcion, direccion, distrito,
    latitud, longitud, telefono, correo_contacto, rango_precio, estado
)
SELECT propietario.usuario_id, categoria.categoria_id, d.tipo, d.nombre, d.descripcion,
       d.direccion, d.distrito, d.latitud, d.longitud, d.telefono, d.correo, d.rango, 'activo'
FROM (VALUES
    ('restaurante', 'Cocina peruana', 'restaurante', 'Central',
     'Cocina peruana de autor basada en los pisos ecologicos y la biodiversidad del pais.',
     'Av. Pedro de Osma 301', 'Barranco', -12.1496000::DECIMAL(10,7), -77.0207000::DECIMAL(10,7),
     '+51 1 242 8515', 'reservas@central.example', 3::SMALLINT),
    ('restaurante', 'Cocina peruana', 'restaurante', 'Maido',
     'Cocina nikkei con productos peruanos de temporada y pescado fresco.',
     'Calle San Martin 399', 'Miraflores', -12.1228000::DECIMAL(10,7), -77.0309000::DECIMAL(10,7),
     '+51 1 446 2512', 'reservas@maido.example', 3::SMALLINT),
    ('restaurante', 'Cocina peruana', 'restaurante', 'Astrid y Gaston',
     'Cocina peruana contemporanea con ingredientes locales y trazabilidad de proveedores.',
     'Av. Paz Soldan 290', 'San Isidro', -12.0953000::DECIMAL(10,7), -77.0357000::DECIMAL(10,7),
     '+51 1 442 2777', 'reservas@astridygaston.example', 3::SMALLINT),
    ('restaurante', 'Cocina peruana', 'restaurante', 'La Mar Cebicheria',
     'Cebichera tradicional con pescados y mariscos frescos del dia.',
     'Av. Mariscal La Mar 770', 'Miraflores', -12.1192000::DECIMAL(10,7), -77.0361000::DECIMAL(10,7),
     '+51 1 421 3365', 'contacto@lamar.example', 2::SMALLINT),
    ('restaurante', 'Cocina peruana', 'restaurante', 'Panchita',
     'Cocina criolla peruana con anticuchos, guisos y postres tradicionales.',
     'Av. 2 de Mayo 298', 'Miraflores', -12.1155000::DECIMAL(10,7), -77.0368000::DECIMAL(10,7),
     '+51 1 242 5395', 'contacto@panchita.example', 2::SMALLINT),
    ('restaurante', 'Cocina peruana', 'restaurante', 'Tanta',
     'Cocina peruana cotidiana: causas, tiraditos, lomo saltado y sanguches.',
     'Av. Santa Cruz 805', 'Miraflores', -12.1075000::DECIMAL(10,7), -77.0377000::DECIMAL(10,7),
     '+51 1 242 5252', 'contacto@tanta.example', 2::SMALLINT),
    ('restaurante', 'Cocina peruana', 'restaurante', 'Isolina Taberna Peruana',
     'Taberna con guisos y platos peruanos de porcion generosa.',
     'Av. San Martin 101', 'Barranco', -12.1458000::DECIMAL(10,7), -77.0210000::DECIMAL(10,7),
     '+51 1 247 7710', 'contacto@isolina.example', 2::SMALLINT),
    ('comerciante', 'Ferias y mercados', 'comercio', 'Bioferia de Miraflores',
     'Feria de productores organicos y agroecologicos con frutas, verduras y granos andinos.',
     'Parque Reducto, Av. Benavides', 'Miraflores', -12.1263000::DECIMAL(10,7), -77.0345000::DECIMAL(10,7),
     '+51 900 333 301', 'info@bioferia.example', 1::SMALLINT),
    ('comerciante', 'Ferias y mercados', 'comercio', 'Mercado de Surquillo',
     'Mercado tradicional con frutas, verduras, pescados y productos frescos de temporada.',
     'Av. Angamos Este 2750', 'Surquillo', -12.1120000::DECIMAL(10,7), -77.0120000::DECIMAL(10,7),
     '+51 900 333 302', 'info@mercadosurquillo.example', 1::SMALLINT),
    ('comerciante', 'Ferias y mercados', 'comercio', 'Mercado de Magdalena',
     'Mercado de barrio con productos frescos, granos y menestras.',
     'Av. Brasil 3501', 'Magdalena del Mar', -12.0970000::DECIMAL(10,7), -77.0720000::DECIMAL(10,7),
     '+51 900 333 303', 'info@mercadomagdalena.example', 1::SMALLINT),
    ('comerciante', 'Ferias y mercados', 'comercio', 'Tienda Natural San Martin',
     'Productos naturales, granos andinos y snacks saludables para el dia a dia.',
     'Av. Alfredo Mendiola 1500', 'San Martin de Porres', -12.0090000::DECIMAL(10,7), -77.0640000::DECIMAL(10,7),
     '+51 900 333 304', 'info@naturalsmp.example', 1::SMALLINT)
) AS d(rol, categoria, tipo, nombre, descripcion, direccion, distrito, latitud, longitud, telefono, correo, rango)
JOIN usuarios propietario
  ON propietario.correo = CASE WHEN d.rol = 'restaurante'
       THEN 'demo.restaurante@ecomarket.example' ELSE 'demo.comerciante@ecomarket.example' END
JOIN categorias categoria ON categoria.nombre = d.categoria AND categoria.ambito = 'establecimiento'
WHERE NOT EXISTS (SELECT 1 FROM establecimientos e WHERE e.nombre = d.nombre);

INSERT INTO imagenes (establecimiento_id, url, es_principal)
SELECT e.establecimiento_id, d.url, TRUE
FROM (VALUES
    ('Central', '/assets/6ccb4.png'),
    ('Maido', '/assets/6ccb4.png'),
    ('Astrid y Gaston', '/assets/6ccb4.png'),
    ('La Mar Cebicheria', '/assets/6ccb4.png'),
    ('Panchita', '/assets/6ccb4.png'),
    ('Tanta', '/assets/6ccb4.png'),
    ('Isolina Taberna Peruana', '/assets/6ccb4.png'),
    ('Bioferia de Miraflores', '/assets/b5ef7.png'),
    ('Mercado de Surquillo', '/assets/1b4c4.png'),
    ('Mercado de Magdalena', '/assets/1b4c4.png'),
    ('Tienda Natural San Martin', '/assets/1b4c4.png')
) AS d(nombre, url)
JOIN establecimientos e ON e.nombre = d.nombre
WHERE NOT EXISTS (
    SELECT 1 FROM imagenes i
    WHERE i.establecimiento_id = e.establecimiento_id AND i.url = d.url
);

INSERT INTO publicaciones (
    establecimiento_id, categoria_id, nombre, descripcion, ingredientes, presentacion,
    precio, disponible, estado
)
SELECT e.establecimiento_id, c.categoria_id, d.nombre, d.descripcion, d.ingredientes,
       d.presentacion, d.precio, TRUE, 'publicada'
FROM (VALUES
    ('Central', 'Principales', 'Pesca del dia andina',
     'Pescado fresco con tuberculos y hierbas andinas.',
     'Pescado del dia, papa nativa, oca, huacatay', '1 porcion', 95.00::DECIMAL(10,2)),
    ('Maido', 'Entrantes', 'Cebiche nikkei',
     'Pescado fresco marinado con citricos y toque oriental.',
     'Pescado, limon, aji amarillo, cebolla, camote', '1 porcion', 58.00::DECIMAL(10,2)),
    ('Astrid y Gaston', 'Principales', 'Cuy crocante',
     'Preparacion contemporanea de un clasico andino.',
     'Cuy, papa, hierbas, salsa de aji', '1 porcion', 85.00::DECIMAL(10,2)),
    ('La Mar Cebicheria', 'Entrantes', 'Cebiche clasico',
     'Pescado del dia con limon, aji limo y cebolla roja.',
     'Pescado, limon, aji limo, cebolla roja, camote, choclo', '1 porcion', 52.00::DECIMAL(10,2)),
    ('Panchita', 'Principales', 'Anticuchos de corazon',
     'Brochetas marinadas en aji panca, acompanadas de papa y choclo.',
     'Corazon de res, aji panca, papa, choclo', '1 porcion', 38.00::DECIMAL(10,2)),
    ('Tanta', 'Principales', 'Lomo saltado',
     'Salteado criollo de lomo con cebolla, tomate y papas.',
     'Lomo, cebolla, tomate, aji amarillo, papa, arroz', '1 porcion', 42.00::DECIMAL(10,2)),
    ('Tanta', 'Entrantes', 'Causa limena',
     'Causa de papa amarilla rellena de pollo y palta.',
     'Papa amarilla, pollo, palta, limon, aji amarillo', '1 porcion', 28.00::DECIMAL(10,2)),
    ('Isolina Taberna Peruana', 'Principales', 'Aji de gallina',
     'Guiso cremoso de gallina con aji amarillo y arroz.',
     'Gallina, aji amarillo, pan, nueces, arroz, papa', '1 porcion', 36.00::DECIMAL(10,2)),
    ('Bioferia de Miraflores', 'Frescos', 'Canasta organica de frutas',
     'Frutas organicas de temporada de productores locales.',
     'Frutas organicas de temporada', '2 kg', 24.00::DECIMAL(10,2)),
    ('Mercado de Surquillo', 'Frescos', 'Verduras frescas de temporada',
     'Seleccion de verduras de temporada.',
     'Verduras de temporada', '1 kg', 8.00::DECIMAL(10,2)),
    ('Mercado de Magdalena', 'Frescos', 'Quinua en grano',
     'Quinua peruana en grano.',
     'Quinua', '500 g', 7.50::DECIMAL(10,2)),
    ('Tienda Natural San Martin', 'Cereales', 'Kiwicha y quinua pop',
     'Snack de granos andinos sin azucar anadida.',
     'Kiwicha, quinua', '250 g', 9.50::DECIMAL(10,2))
) AS d(establecimiento, categoria, nombre, descripcion, ingredientes, presentacion, precio)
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
    ('Pesca del dia andina', '/assets/84c7d.png'),
    ('Cebiche nikkei', '/assets/84c7d.png'),
    ('Cuy crocante', '/assets/84c7d.png'),
    ('Cebiche clasico', '/assets/84c7d.png'),
    ('Anticuchos de corazon', '/assets/84c7d.png'),
    ('Lomo saltado', '/assets/84c7d.png'),
    ('Causa limena', '/assets/d3772.png'),
    ('Aji de gallina', '/assets/84c7d.png'),
    ('Canasta organica de frutas', '/assets/d78d3.png'),
    ('Verduras frescas de temporada', '/assets/d3772.png'),
    ('Quinua en grano', '/assets/9e565.png'),
    ('Kiwicha y quinua pop', '/assets/9e565.png')
) AS d(nombre, url)
JOIN publicaciones p ON p.nombre = d.nombre
WHERE NOT EXISTS (
    SELECT 1 FROM imagenes i
    WHERE i.publicacion_id = p.publicacion_id AND i.url = d.url
);

INSERT INTO establecimiento_etiqueta (establecimiento_id, etiqueta_id)
SELECT e.establecimiento_id, t.etiqueta_id
FROM establecimientos e
JOIN etiquetas t ON t.nombre IN ('Local', 'Fresco')
WHERE e.nombre IN (
    'Central', 'Maido', 'Astrid y Gaston', 'La Mar Cebicheria', 'Panchita', 'Tanta',
    'Isolina Taberna Peruana', 'Bioferia de Miraflores', 'Mercado de Surquillo',
    'Mercado de Magdalena', 'Tienda Natural San Martin'
)
AND NOT EXISTS (
    SELECT 1 FROM establecimiento_etiqueta et
    WHERE et.establecimiento_id = e.establecimiento_id AND et.etiqueta_id = t.etiqueta_id
);
