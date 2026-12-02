-- a bit of everything to present the app: products of every family, orders in
-- every status, stock movements and a cart ready for the checkout
-- admin: admin_demo; clients: sofia_rojas, mateo_soto and valeria_cruz

\ir comun/preambulo.sql

INSERT INTO categoria (nombre_categoria, abreviatura, costo_importacion, margen_ganancia, activo)
VALUES
  ('Videojuegos', 'VJS', 20.00, 20.00, TRUE),
  ('Legos', 'LEG', 15.00, 18.00, TRUE),
  ('Trading Cards', 'TCD', 13.00, 35.00, TRUE);

-- the percentages are copied from the category, like the app does
INSERT INTO producto (codigo_interno, nombre, descripcion, costo_importacion, costo_item,
                      margen_ganancia, cantidad_disponible, umbral_stock,
                      permite_contra_pedido, activo)
VALUES
  ('VJS-001', 'God of War Ragnarök (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 49.99, 20.00, 15, 5, FALSE, TRUE),
  ('VJS-002', 'Marvel''s Spider-Man 2 (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 69.99, 20.00, 9, 5, FALSE, TRUE),
  ('VJS-003', 'Astro Bot (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 59.99, 20.00, 3, 5, FALSE, TRUE),
  ('VJS-004', 'The Legend of Zelda: Tears of the Kingdom (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 12, 5, FALSE, TRUE),
  ('VJS-005', 'Mario Kart 8 Deluxe (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 49.99, 20.00, 25, 5, FALSE, TRUE),
  ('VJS-006', 'Super Mario Bros. Wonder (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 0, 5, TRUE, TRUE),
  ('LEG-001', 'LEGO Star Wars Halcón Milenario 75375', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 84.99, 18.00, 6, 5, FALSE, TRUE),
  ('LEG-002', 'LEGO Icons Ramo de Flores 10280', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 59.99, 18.00, 11, 5, FALSE, TRUE),
  ('LEG-003', 'LEGO Harry Potter Castillo de Hogwarts 76419', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 169.99, 18.00, 2, 5, TRUE, TRUE),
  ('TCD-001', 'Pokémon TCG Elite Trainer Box 151', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 49.99, 35.00, 14, 5, FALSE, TRUE),
  ('TCD-002', 'Pokémon TCG Tin Charizard ex', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 24.99, 35.00, 30, 5, FALSE, TRUE),
  ('TCD-003', 'Pokémon TCG Booster Box Fuerzas Temporales', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 143.64, 35.00, 4, 5, FALSE, TRUE),
  ('TCD-004', 'Yu-Gi-Oh! 25th Anniversary Tin: Dueling Heroes', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 39.99, 35.00, 18, 5, FALSE, TRUE),
  ('TCD-005', 'Yu-Gi-Oh! Structure Deck: Albaz Strike', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 9.99, 35.00, 40, 5, FALSE, TRUE),
  ('TCD-006', 'Yu-Gi-Oh! Booster Box Phantom Nightmare', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 89.99, 35.00, 0, 5, FALSE, TRUE);

-- every product needs a category, a trigger checks it on commit
INSERT INTO clasifica (codigo_interno, nombre_categoria)
VALUES
  ('VJS-001', 'Videojuegos'),
  ('VJS-002', 'Videojuegos'),
  ('VJS-003', 'Videojuegos'),
  ('VJS-004', 'Videojuegos'),
  ('VJS-005', 'Videojuegos'),
  ('VJS-006', 'Videojuegos'),
  ('LEG-001', 'Legos'),
  ('LEG-002', 'Legos'),
  ('LEG-003', 'Legos'),
  ('TCD-001', 'Trading Cards'),
  ('TCD-002', 'Trading Cards'),
  ('TCD-003', 'Trading Cards'),
  ('TCD-004', 'Trading Cards'),
  ('TCD-005', 'Trading Cards'),
  ('TCD-006', 'Trading Cards');

INSERT INTO imagen_producto (codigo_interno, url, alt_text, es_principal)
VALUES
  ('VJS-001', '/uploads/products/god-of-war-ragnarok-ps5.webp', 'God of War Ragnarök (PS5)', TRUE),
  ('VJS-001', '/uploads/products/god-of-war-ragnarok-ps5-2.webp', 'God of War Ragnarök (PS5) - vista 2', FALSE),
  ('VJS-001', '/uploads/products/god-of-war-ragnarok-ps5-3.webp', 'God of War Ragnarök (PS5) - vista 3', FALSE),
  ('VJS-002', '/uploads/products/marvels-spider-man-2-ps5.webp', 'Marvel''s Spider-Man 2 (PS5)', TRUE),
  ('VJS-002', '/uploads/products/marvels-spider-man-2-ps5-2.webp', 'Marvel''s Spider-Man 2 (PS5) - vista 2', FALSE),
  ('VJS-003', '/uploads/products/astro-bot-ps5.webp', 'Astro Bot (PS5)', TRUE),
  ('VJS-004', '/uploads/products/the-legend-of-zelda-tears-of-the-kingdom-switch.webp', 'The Legend of Zelda: Tears of the Kingdom (Switch)', TRUE),
  ('VJS-004', '/uploads/products/the-legend-of-zelda-tears-of-the-kingdom-switch-2.webp', 'The Legend of Zelda: Tears of the Kingdom (Switch) - vista 2', FALSE),
  ('VJS-004', '/uploads/products/the-legend-of-zelda-tears-of-the-kingdom-switch-3.webp', 'The Legend of Zelda: Tears of the Kingdom (Switch) - vista 3', FALSE),
  ('VJS-005', '/uploads/products/mario-kart-8-deluxe-switch.webp', 'Mario Kart 8 Deluxe (Switch)', TRUE),
  ('VJS-006', '/uploads/products/super-mario-bros-wonder-switch.webp', 'Super Mario Bros. Wonder (Switch)', TRUE),
  ('LEG-001', '/uploads/products/lego-star-wars-halcon-milenario-75375.webp', 'LEGO Star Wars Halcón Milenario 75375', TRUE),
  ('LEG-001', '/uploads/products/lego-star-wars-halcon-milenario-75375-2.webp', 'LEGO Star Wars Halcón Milenario 75375 - vista 2', FALSE),
  ('LEG-002', '/uploads/products/lego-icons-ramo-de-flores-10280.webp', 'LEGO Icons Ramo de Flores 10280', TRUE),
  ('LEG-003', '/uploads/products/lego-harry-potter-castillo-de-hogwarts-76419.webp', 'LEGO Harry Potter Castillo de Hogwarts 76419', TRUE),
  ('TCD-001', '/uploads/products/pokemon-tcg-elite-trainer-box-151.webp', 'Pokémon TCG Elite Trainer Box 151', TRUE),
  ('TCD-002', '/uploads/products/pokemon-tcg-tin-charizard-ex.webp', 'Pokémon TCG Tin Charizard ex', TRUE),
  ('TCD-003', '/uploads/products/pokemon-tcg-booster-box-fuerzas-temporales.webp', 'Pokémon TCG Booster Box Fuerzas Temporales', TRUE),
  ('TCD-004', '/uploads/products/yu-gi-oh-25th-anniversary-tin-dueling-heroes.webp', 'Yu-Gi-Oh! 25th Anniversary Tin: Dueling Heroes', TRUE),
  ('TCD-005', '/uploads/products/yu-gi-oh-structure-deck-albaz-strike.webp', 'Yu-Gi-Oh! Structure Deck: Albaz Strike', TRUE),
  ('TCD-006', '/uploads/products/yu-gi-oh-booster-box-phantom-nightmare.webp', 'Yu-Gi-Oh! Booster Box Phantom Nightmare', TRUE);

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES
  ('admin_demo', 'admin@demo.test', :'hash_prueba'),
  ('sofia_rojas', 'sofia@demo.test', :'hash_prueba'),
  ('mateo_soto', 'mateo@demo.test', :'hash_prueba'),
  ('valeria_cruz', 'valeria@demo.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES
  ('admin_demo');

INSERT INTO cliente (nombre_usuario, identificacion, nombre_completo, telefono, nombre_categoria_cliente)
VALUES
  ('sofia_rojas', '1-1234-5678', 'Sofía Rojas Araya', '8888-1234', 'frecuente'),
  ('mateo_soto', '2-0456-0789', 'Mateo Soto Villalobos', '8777-4567', 'regular'),
  ('valeria_cruz', '3-0789-0123', 'Valeria Cruz Badilla', '8666-7890', 'regular');

INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, fecha_entrega, estado,
                    metodo_pago, nombre_canton, nombre_distrito, senias)
VALUES
  ('JT-2026-001', 'sofia_rojas', CURRENT_DATE - 34, CURRENT_DATE - 31, 'Entregado', 'Tarjeta', 'Escazú', 'San Rafael', 'Del Centro Comercial Multiplaza 200 m sur'),
  ('JT-2026-002', 'mateo_soto', CURRENT_DATE - 21, CURRENT_DATE - 17, 'Entregado', 'SINPE', 'Alajuela', 'Alajuela', 'Del parque central 100 m norte y 50 m este'),
  ('JT-2026-003', 'sofia_rojas', CURRENT_DATE - 14, NULL, 'Enviado', 'Transferencia', 'Escazú', 'San Rafael', 'Del Centro Comercial Multiplaza 200 m sur'),
  ('JT-2026-004', 'valeria_cruz', CURRENT_DATE - 9, NULL, 'Cancelado', 'Efectivo', 'Cartago', 'Oriental', 'Costado norte de la Basílica de los Ángeles'),
  ('JT-2026-005', 'mateo_soto', CURRENT_DATE - 5, NULL, 'En proceso', 'Tarjeta', 'Alajuela', 'Alajuela', 'Del parque central 100 m norte y 50 m este'),
  ('JT-2026-006', 'sofia_rojas', CURRENT_DATE - 1, NULL, 'Pendiente', 'Tarjeta', 'Escazú', 'San Rafael', 'Del Centro Comercial Multiplaza 200 m sur');

-- these orders were already shipped, delivered or cancelled, and lines can no longer be
-- added to them (rvw_detalle_pedido_bloqueo); the check is off while their lines load
ALTER TABLE detalle_pedido DISABLE TRIGGER rvw_detalle_pedido_bloqueo;

-- the unit price is the product price with tax when the order was placed;
-- cost, name and family are copied from the product, as checkout does
INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido,
                            costo_unitario, nombre_producto, nombre_categoria)
SELECT l.numero_guia, l.codigo_interno, l.cantidad, l.precio_unitario, l.contra_pedido,
       p.costo_item + round(p.costo_item * coalesce(p.costo_importacion, 0) / 100, 2),
       p.nombre, c.nombre_categoria
FROM (VALUES
  ('JT-2026-001', 'VJS-001', 1, 81.35, FALSE),
  ('JT-2026-001', 'TCD-001', 2, 86.17, FALSE),
  ('JT-2026-002', 'VJS-005', 1, 81.35, FALSE),
  ('JT-2026-002', 'TCD-005', 3, 17.22, FALSE),
  ('JT-2026-003', 'VJS-004', 1, 97.62, FALSE),
  ('JT-2026-003', 'LEG-001', 1, 130.32, FALSE),
  ('JT-2026-003', 'TCD-002', 2, 43.08, FALSE),
  ('JT-2026-004', 'TCD-003', 1, 247.61, FALSE),
  ('JT-2026-005', 'VJS-002', 1, 113.89, FALSE),
  ('JT-2026-005', 'VJS-006', 1, 97.62, TRUE),
  ('JT-2026-006', 'LEG-003', 2, 260.67, TRUE),
  ('JT-2026-006', 'TCD-001', 1, 86.17, FALSE)
) AS l (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido)
JOIN producto AS p USING (codigo_interno)
JOIN clasifica AS c USING (codigo_interno);

ALTER TABLE detalle_pedido ENABLE TRIGGER rvw_detalle_pedido_bloqueo;

-- admin_demo lowered LEG-003 in JT-2026-006 (still pending) from 3 to 2 units, so the
-- store owes sofia_rojas one unit; the database adds it to her credit
INSERT INTO modificacion_pedido (numero_guia, registrado_por, fecha)
VALUES ('JT-2026-006', 'admin_demo', now() - interval '2 hours');

INSERT INTO cambio_pedido (id_modificacion, tipo, codigo_interno, nombre_producto, precio_unitario,
                           cantidad_anterior, cantidad_nueva)
SELECT (SELECT max(id) FROM modificacion_pedido), 'Producto', codigo_interno, nombre, 260.67, 3, 2
FROM producto WHERE codigo_interno = 'LEG-003';

INSERT INTO movimiento_credito (nombre_usuario, monto, motivo, numero_guia, id_cambio, registrado_por, fecha)
SELECT 'sofia_rojas', 260.67, nombre || ': cantidad 3 → 2', 'JT-2026-006',
       (SELECT max(id) FROM cambio_pedido), 'admin_demo', now() - interval '2 hours'
FROM producto WHERE codigo_interno = 'LEG-003';

INSERT INTO actualizacion_stock (codigo_interno, operacion, cantidad, fecha_actualizacion, registrado_por)
VALUES
  ('VJS-003', 'Entrada', 10, CURRENT_DATE - 20, 'admin_demo'),
  ('VJS-003', 'Salida', 7, CURRENT_DATE - 4, 'admin_demo'),
  ('TCD-003', 'Entrada', 6, CURRENT_DATE - 30, 'admin_demo'),
  ('TCD-003', 'Salida', 2, CURRENT_DATE - 9, 'admin_demo'),
  ('TCD-006', 'Entrada', 5, CURRENT_DATE - 25, 'admin_demo'),
  ('TCD-006', 'Salida', 5, CURRENT_DATE - 3, 'admin_demo');

INSERT INTO carrito (nombre_usuario)
VALUES
  ('sofia_rojas');

INSERT INTO detalle_carrito (nombre_usuario, codigo_interno, cantidad)
VALUES
  ('sofia_rojas', 'VJS-003', 1),
  ('sofia_rojas', 'LEG-002', 1),
  ('sofia_rojas', 'TCD-004', 2);
