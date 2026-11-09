-- one client per cart situation the checkout has to handle
-- admin: admin_carritos; each client is named after its cart

\ir comun/preambulo.sql

INSERT INTO categoria (nombre_categoria, abreviatura, costo_importacion, margen_ganancia, activo)
VALUES
  ('Videojuegos', 'VJS', 20.00, 20.00, TRUE),
  ('Legos', 'LEG', 15.00, 18.00, TRUE),
  ('Trading Cards', 'TCD', 13.00, 35.00, TRUE),
  ('Coleccionables', 'COL', 10.00, 25.00, FALSE);

-- the percentages are copied from the category, like the app does
INSERT INTO producto (codigo_interno, nombre, descripcion, costo_importacion, costo_item,
                      margen_ganancia, cantidad_disponible, umbral_stock,
                      permite_contra_pedido, activo)
VALUES
  ('VJS-001', 'Gran Turismo 7 (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 49.99, 20.00, 20, 5, FALSE, TRUE),
  ('VJS-002', 'Animal Crossing: New Horizons (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 49.99, 20.00, 15, 5, FALSE, TRUE),
  ('TCD-001', 'Pokémon TCG Sobre Escarlata y Púrpura', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 4.99, 35.00, 100, 5, FALSE, TRUE),
  ('LEG-001', 'LEGO Speed Champions McLaren Solus GT 76918', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 24.99, 18.00, 2, 5, FALSE, TRUE),
  ('VJS-003', 'Demon''s Souls (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 39.99, 20.00, 10, 5, FALSE, FALSE),  -- inactive
  ('COL-001', 'Yu-Gi-Oh! Figura Mago Oscuro Edición Coleccionista', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 10.00, 79.99, 25.00, 5, 5, FALSE, TRUE),  -- its category is inactive
  ('LEG-002', 'LEGO Icons Ramo de Flores 10280', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 59.99, 18.00, 2, 5, TRUE, TRUE),
  ('VJS-004', 'Splatoon 3 (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 0, 5, FALSE, TRUE);  -- sold out, no back orders

-- every product needs a category, a trigger checks it on commit
INSERT INTO clasifica (codigo_interno, nombre_categoria)
VALUES
  ('VJS-001', 'Videojuegos'),
  ('VJS-002', 'Videojuegos'),
  ('TCD-001', 'Trading Cards'),
  ('LEG-001', 'Legos'),
  ('VJS-003', 'Videojuegos'),
  ('COL-001', 'Coleccionables'),
  ('LEG-002', 'Legos'),
  ('VJS-004', 'Videojuegos');

INSERT INTO imagen_producto (codigo_interno, url, alt_text, es_principal)
VALUES
  ('VJS-001', 'https://placehold.co/500x500/003791/FFFFFF?text=Gran%20Turismo%207%20%28PS5%29', 'Gran Turismo 7 (PS5)', TRUE),
  ('VJS-002', 'https://placehold.co/500x500/E60012/FFFFFF?text=Animal%20Crossing%3A%20New%20Horizons%20%28Switch%29', 'Animal Crossing: New Horizons (Switch)', TRUE),
  ('TCD-001', 'https://placehold.co/500x500/FFCB05/FFFFFF?text=Pok%C3%A9mon%20TCG%20Sobre%20Escarlata%20y%20P%C3%BArpura', 'Pokémon TCG Sobre Escarlata y Púrpura', TRUE),
  ('LEG-001', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Speed%20Champions%20McLaren%20Solus%20GT%2076918', 'LEGO Speed Champions McLaren Solus GT 76918', TRUE),
  ('VJS-003', 'https://placehold.co/500x500/003791/FFFFFF?text=Demon%27s%20Souls%20%28PS5%29', 'Demon''s Souls (PS5)', TRUE),
  ('COL-001', 'https://placehold.co/500x500/6A0DAD/FFFFFF?text=Yu-Gi-Oh%21%20Figura%20Mago%20Oscuro%20Edici%C3%B3n%20Coleccionista', 'Yu-Gi-Oh! Figura Mago Oscuro Edición Coleccionista', TRUE),
  ('LEG-002', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Icons%20Ramo%20de%20Flores%2010280', 'LEGO Icons Ramo de Flores 10280', TRUE),
  ('VJS-004', 'https://placehold.co/500x500/E60012/FFFFFF?text=Splatoon%203%20%28Switch%29', 'Splatoon 3 (Switch)', TRUE);

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES
  ('admin_carritos', 'admin@carritos.test', :'hash_prueba'),
  ('carrito_normal', 'normal@carritos.test', :'hash_prueba'),
  ('carrito_excede', 'excede@carritos.test', :'hash_prueba'),
  ('carrito_inactivo', 'inactivo@carritos.test', :'hash_prueba'),
  ('carrito_categoria', 'categoria@carritos.test', :'hash_prueba'),
  ('carrito_contra', 'contra@carritos.test', :'hash_prueba'),
  ('carrito_agotado', 'agotado@carritos.test', :'hash_prueba'),
  ('carrito_vacio', 'vacio@carritos.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES
  ('admin_carritos');

INSERT INTO cliente (nombre_usuario, identificacion, nombre_completo, telefono, nombre_categoria_cliente)
VALUES
  ('carrito_normal', '1-0101-0101', 'Gabriela Rojas Pérez', '8701-0101', 'regular'),
  ('carrito_excede', '1-0202-0202', 'Hugo Salas Arias', '8702-0202', 'regular'),
  ('carrito_inactivo', '1-0303-0303', 'Irene Campos Mora', '8703-0303', 'regular'),
  ('carrito_categoria', '1-0404-0404', 'Jorge Navarro Ruiz', '8704-0404', 'frecuente'),
  ('carrito_contra', '1-0505-0505', 'Karla Monge Vega', '8705-0505', 'regular'),
  ('carrito_agotado', '1-0606-0606', 'Luis Herrera Calvo', '8706-0606', 'regular'),
  ('carrito_vacio', '1-0707-0707', 'María Fallas Ortiz', NULL, 'regular');

INSERT INTO carrito (nombre_usuario)
VALUES
  ('carrito_normal'),  -- everything available, the checkout works
  ('carrito_excede'),  -- 5 units of a product with 2 in stock and no back orders
  ('carrito_inactivo'),  -- has an inactive product
  ('carrito_categoria'),  -- has a product of an inactive category
  ('carrito_contra'),  -- 5 units of a product with 2 in stock, 3 go back to back
  ('carrito_agotado'),  -- has a sold out product
  ('carrito_vacio');  -- no items

INSERT INTO detalle_carrito (nombre_usuario, codigo_interno, cantidad)
VALUES
  ('carrito_normal', 'VJS-001', 1),
  ('carrito_normal', 'VJS-002', 2),
  ('carrito_normal', 'TCD-001', 5),
  ('carrito_excede', 'VJS-001', 1),
  ('carrito_excede', 'LEG-001', 5),
  ('carrito_inactivo', 'VJS-002', 1),
  ('carrito_inactivo', 'VJS-003', 1),
  ('carrito_categoria', 'TCD-001', 3),
  ('carrito_categoria', 'COL-001', 1),
  ('carrito_contra', 'LEG-002', 5),
  ('carrito_agotado', 'VJS-001', 1),
  ('carrito_agotado', 'VJS-004', 1);
