-- 25 orders in every status and payment method, placed over the last 60 days
-- admin: admin_pedidos; clients: ana_mora, bruno_vargas, carla_jimenez, diego_castro,
-- elena_quesada and fabian_sin_pedidos, who has no orders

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
  ('VJS-001', 'God of War Ragnarök (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 49.99, 20.00, 18, 5, FALSE, TRUE),
  ('VJS-002', 'Marvel''s Spider-Man 2 (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 69.99, 20.00, 12, 5, FALSE, TRUE),
  ('VJS-003', 'Elden Ring (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 59.99, 20.00, 25, 5, FALSE, TRUE),
  ('VJS-004', 'The Legend of Zelda: Tears of the Kingdom (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 20, 5, FALSE, TRUE),
  ('VJS-005', 'Mario Kart 8 Deluxe (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 49.99, 20.00, 30, 5, FALSE, TRUE),
  ('VJS-006', 'Super Mario Bros. Wonder (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 0, 5, TRUE, TRUE),
  ('LEG-001', 'LEGO Star Wars Halcón Milenario 75375', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 84.99, 18.00, 6, 5, FALSE, TRUE),
  ('LEG-002', 'LEGO Harry Potter Castillo de Hogwarts 76419', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 169.99, 18.00, 0, 5, TRUE, TRUE),
  ('LEG-003', 'LEGO Technic Ferrari Daytona SP3 42143', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 399.99, 18.00, 3, 5, FALSE, TRUE),
  ('TCD-001', 'Pokémon TCG Elite Trainer Box 151', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 49.99, 35.00, 15, 5, FALSE, TRUE),
  ('TCD-002', 'Pokémon TCG Tin Charizard ex', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 24.99, 35.00, 40, 5, FALSE, TRUE),
  ('TCD-003', 'Yu-Gi-Oh! 25th Anniversary Tin: Dueling Heroes', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 39.99, 35.00, 22, 5, FALSE, TRUE);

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
  ('TCD-003', 'Trading Cards');

INSERT INTO imagen_producto (codigo_interno, url, alt_text, es_principal)
VALUES
  ('VJS-001', '/uploads/products/god-of-war-ragnarok-ps5.webp', 'God of War Ragnarök (PS5)', TRUE),
  ('VJS-002', '/uploads/products/marvels-spider-man-2-ps5.webp', 'Marvel''s Spider-Man 2 (PS5)', TRUE),
  ('VJS-003', '/uploads/products/elden-ring-ps5.webp', 'Elden Ring (PS5)', TRUE),
  ('VJS-004', '/uploads/products/the-legend-of-zelda-tears-of-the-kingdom-switch.webp', 'The Legend of Zelda: Tears of the Kingdom (Switch)', TRUE),
  ('VJS-005', '/uploads/products/mario-kart-8-deluxe-switch.webp', 'Mario Kart 8 Deluxe (Switch)', TRUE),
  ('VJS-006', '/uploads/products/super-mario-bros-wonder-switch.webp', 'Super Mario Bros. Wonder (Switch)', TRUE),
  ('LEG-001', '/uploads/products/lego-star-wars-halcon-milenario-75375.webp', 'LEGO Star Wars Halcón Milenario 75375', TRUE),
  ('LEG-002', '/uploads/products/lego-harry-potter-castillo-de-hogwarts-76419.webp', 'LEGO Harry Potter Castillo de Hogwarts 76419', TRUE),
  ('LEG-003', '/uploads/products/lego-technic-ferrari-daytona-sp3-42143.webp', 'LEGO Technic Ferrari Daytona SP3 42143', TRUE),
  ('TCD-001', '/uploads/products/pokemon-tcg-elite-trainer-box-151.webp', 'Pokémon TCG Elite Trainer Box 151', TRUE),
  ('TCD-002', '/uploads/products/pokemon-tcg-tin-charizard-ex.webp', 'Pokémon TCG Tin Charizard ex', TRUE),
  ('TCD-003', '/uploads/products/yu-gi-oh-25th-anniversary-tin-dueling-heroes.webp', 'Yu-Gi-Oh! 25th Anniversary Tin: Dueling Heroes', TRUE);

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES
  ('admin_pedidos', 'admin@pedidos.test', :'hash_prueba'),
  ('ana_mora', 'ana@pedidos.test', :'hash_prueba'),
  ('bruno_vargas', 'bruno@pedidos.test', :'hash_prueba'),
  ('carla_jimenez', 'carla@pedidos.test', :'hash_prueba'),
  ('diego_castro', 'diego@pedidos.test', :'hash_prueba'),
  ('elena_quesada', 'elena@pedidos.test', :'hash_prueba'),
  ('fabian_sin_pedidos', 'fabian@pedidos.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES
  ('admin_pedidos');

INSERT INTO cliente (nombre_usuario, identificacion, nombre_completo, telefono, nombre_categoria_cliente)
VALUES
  ('ana_mora', '1-1111-1111', 'Ana Mora Solís', '8811-1111', 'frecuente'),
  ('bruno_vargas', '2-2222-2222', 'Bruno Vargas Rojas', '8822-2222', 'regular'),
  ('carla_jimenez', '3-3333-3333', 'Carla Jiménez Chaves', '8833-3333', 'frecuente'),
  ('diego_castro', '4-4444-4444', 'Diego Castro Méndez', NULL, 'regular'),
  ('elena_quesada', '5-5555-5555', 'Elena Quesada Brenes', '8855-5555', 'regular'),
  ('fabian_sin_pedidos', '6-6666-6666', 'Fabián Ulate Soto', '8866-6666', 'regular');

INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, fecha_entrega, estado,
                    metodo_pago, nombre_canton, nombre_distrito, senias)
VALUES
  ('JT-2026-001', 'bruno_vargas', CURRENT_DATE - 58, CURRENT_DATE - 54, 'Entregado', 'Transferencia', 'Escazú', 'San Rafael', 'Del Centro Comercial Multiplaza 200 m sur'),
  ('JT-2026-002', 'carla_jimenez', CURRENT_DATE - 52, CURRENT_DATE - 49, 'Entregado', 'SINPE', 'Montes de Oca', 'San Pedro', 'Frente a la Universidad de Costa Rica, casa 12'),
  ('JT-2026-003', 'carla_jimenez', CURRENT_DATE - 48, NULL, 'Cancelado', 'Efectivo', 'La Unión', 'Tres Ríos', 'Urbanización Montufar, casa 7'),
  ('JT-2026-004', 'diego_castro', CURRENT_DATE - 45, CURRENT_DATE - 40, 'Entregado', 'Efectivo', 'Curridabat', 'Granadilla', 'Residencial Las Rosas, casa 33'),
  ('JT-2026-005', 'elena_quesada', CURRENT_DATE - 39, CURRENT_DATE - 37, 'Entregado', 'Tarjeta', 'Alajuela', 'Alajuela', 'Del parque central 100 m norte y 50 m este'),
  ('JT-2026-006', 'ana_mora', CURRENT_DATE - 33, CURRENT_DATE - 29, 'Entregado', 'Transferencia', 'Heredia', 'Mercedes', 'Condominio Vista Verde, torre 2, apto 301'),
  ('JT-2026-007', 'diego_castro', CURRENT_DATE - 30, NULL, 'Cancelado', 'Tarjeta', 'Liberia', 'Liberia', 'Barrio La Victoria, casa esquinera color verde'),
  ('JT-2026-008', 'bruno_vargas', CURRENT_DATE - 27, CURRENT_DATE - 21, 'Entregado', 'SINPE', 'Cartago', 'Oriental', 'Costado norte de la Basílica de los Ángeles'),
  ('JT-2026-009', 'ana_mora', CURRENT_DATE - 20, NULL, 'Enviado', 'SINPE', 'Limón', 'Limón', 'Barrio Roosevelt, casa 45'),
  ('JT-2026-010', 'bruno_vargas', CURRENT_DATE - 15, NULL, 'Enviado', 'Efectivo', 'Pérez Zeledón', 'San Isidro de El General', '200 m oeste de la catedral'),
  ('JT-2026-011', 'ana_mora', CURRENT_DATE - 13, NULL, 'En proceso', 'Efectivo', 'Curridabat', 'Granadilla', 'Residencial Las Rosas, casa 33'),
  ('JT-2026-012', 'carla_jimenez', CURRENT_DATE - 11, NULL, 'Enviado', 'Tarjeta', 'San José', 'Carmen', 'Avenida 2, edificio azul, apartamento 4B'),
  ('JT-2026-013', 'elena_quesada', CURRENT_DATE - 9, NULL, 'Cancelado', 'Transferencia', 'Garabito', 'Jacó', 'Calle Bohío, contiguo al supermercado'),
  ('JT-2026-014', 'bruno_vargas', CURRENT_DATE - 8, NULL, 'En proceso', 'Tarjeta', 'Alajuela', 'Alajuela', 'Del parque central 100 m norte y 50 m este'),
  ('JT-2026-015', 'diego_castro', CURRENT_DATE - 7, NULL, 'Enviado', 'Transferencia', 'Escazú', 'San Rafael', 'Del Centro Comercial Multiplaza 200 m sur'),
  ('JT-2026-016', 'carla_jimenez', CURRENT_DATE - 6, NULL, 'En proceso', 'Transferencia', 'Heredia', 'Mercedes', 'Condominio Vista Verde, torre 2, apto 301'),
  ('JT-2026-017', 'ana_mora', CURRENT_DATE - 6, NULL, 'Pendiente', 'Tarjeta', 'Liberia', 'Liberia', 'Barrio La Victoria, casa esquinera color verde'),
  ('JT-2026-018', 'elena_quesada', CURRENT_DATE - 5, NULL, 'Enviado', 'SINPE', 'Montes de Oca', 'San Pedro', 'Frente a la Universidad de Costa Rica, casa 12'),
  ('JT-2026-019', 'diego_castro', CURRENT_DATE - 4, NULL, 'En proceso', 'SINPE', 'Cartago', 'Oriental', 'Costado norte de la Basílica de los Ángeles'),
  ('JT-2026-020', 'bruno_vargas', CURRENT_DATE - 4, NULL, 'Pendiente', 'Transferencia', 'Garabito', 'Jacó', 'Calle Bohío, contiguo al supermercado'),
  ('JT-2026-021', 'elena_quesada', CURRENT_DATE - 3, NULL, 'En proceso', 'Efectivo', 'La Unión', 'Tres Ríos', 'Urbanización Montufar, casa 7'),
  ('JT-2026-022', 'carla_jimenez', CURRENT_DATE - 3, NULL, 'Pendiente', 'SINPE', 'Limón', 'Limón', 'Barrio Roosevelt, casa 45'),
  ('JT-2026-023', 'diego_castro', CURRENT_DATE - 2, NULL, 'Pendiente', 'Efectivo', 'Pérez Zeledón', 'San Isidro de El General', '200 m oeste de la catedral'),
  ('JT-2026-024', 'elena_quesada', CURRENT_DATE - 1, NULL, 'Pendiente', 'Tarjeta', 'San José', 'Carmen', 'Avenida 2, edificio azul, apartamento 4B'),
  ('JT-2026-025', 'ana_mora', CURRENT_DATE - 0, NULL, 'Pendiente', 'Transferencia', 'Escazú', 'San Rafael', 'Del Centro Comercial Multiplaza 200 m sur');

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
  ('JT-2026-001', 'VJS-006', 2, 97.62, TRUE),
  ('JT-2026-001', 'VJS-001', 3, 81.35, FALSE),
  ('JT-2026-002', 'TCD-002', 3, 43.08, FALSE),
  ('JT-2026-002', 'VJS-006', 1, 97.62, TRUE),
  ('JT-2026-002', 'VJS-001', 2, 81.35, FALSE),
  ('JT-2026-003', 'TCD-003', 2, 68.94, FALSE),
  ('JT-2026-003', 'LEG-001', 3, 130.32, FALSE),
  ('JT-2026-004', 'VJS-004', 1, 97.62, FALSE),
  ('JT-2026-005', 'LEG-003', 2, 613.35, FALSE),
  ('JT-2026-005', 'VJS-004', 3, 97.62, FALSE),
  ('JT-2026-006', 'VJS-002', 3, 113.89, FALSE),
  ('JT-2026-006', 'LEG-003', 1, 613.35, FALSE),
  ('JT-2026-006', 'VJS-004', 2, 97.62, FALSE),
  ('JT-2026-007', 'VJS-005', 3, 81.35, FALSE),
  ('JT-2026-007', 'TCD-003', 1, 68.94, FALSE),
  ('JT-2026-007', 'LEG-001', 2, 130.32, FALSE),
  ('JT-2026-008', 'LEG-001', 1, 130.32, FALSE),
  ('JT-2026-009', 'VJS-003', 2, 97.62, FALSE),
  ('JT-2026-009', 'TCD-001', 3, 86.17, FALSE),
  ('JT-2026-010', 'LEG-002', 3, 260.67, TRUE),
  ('JT-2026-010', 'VJS-003', 1, 97.62, FALSE),
  ('JT-2026-010', 'TCD-001', 2, 86.17, FALSE),
  ('JT-2026-011', 'VJS-004', 1, 97.62, FALSE),
  ('JT-2026-012', 'VJS-001', 1, 81.35, FALSE),
  ('JT-2026-013', 'TCD-001', 1, 86.17, FALSE),
  ('JT-2026-014', 'LEG-003', 2, 613.35, FALSE),
  ('JT-2026-014', 'VJS-004', 3, 97.62, FALSE),
  ('JT-2026-015', 'VJS-006', 2, 97.62, TRUE),
  ('JT-2026-015', 'VJS-001', 3, 81.35, FALSE),
  ('JT-2026-016', 'VJS-002', 3, 113.89, FALSE),
  ('JT-2026-016', 'LEG-003', 1, 613.35, FALSE),
  ('JT-2026-016', 'VJS-004', 2, 97.62, FALSE),
  ('JT-2026-017', 'VJS-005', 3, 81.35, FALSE),
  ('JT-2026-017', 'TCD-003', 1, 68.94, FALSE),
  ('JT-2026-017', 'LEG-001', 2, 130.32, FALSE),
  ('JT-2026-018', 'TCD-002', 3, 43.08, FALSE),
  ('JT-2026-018', 'VJS-006', 1, 97.62, TRUE),
  ('JT-2026-018', 'VJS-001', 2, 81.35, FALSE),
  ('JT-2026-019', 'LEG-001', 1, 130.32, FALSE),
  ('JT-2026-020', 'TCD-001', 1, 86.17, FALSE),
  ('JT-2026-021', 'TCD-003', 2, 68.94, FALSE),
  ('JT-2026-021', 'LEG-001', 3, 130.32, FALSE),
  ('JT-2026-022', 'VJS-003', 2, 97.62, FALSE),
  ('JT-2026-022', 'TCD-001', 3, 86.17, FALSE),
  ('JT-2026-023', 'LEG-002', 3, 260.67, TRUE),
  ('JT-2026-023', 'VJS-003', 1, 97.62, FALSE),
  ('JT-2026-023', 'TCD-001', 2, 86.17, FALSE),
  ('JT-2026-024', 'VJS-001', 1, 81.35, FALSE),
  ('JT-2026-025', 'VJS-006', 2, 97.62, TRUE),
  ('JT-2026-025', 'VJS-001', 3, 81.35, FALSE)
) AS l (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido)
JOIN producto AS p USING (codigo_interno)
JOIN clasifica AS c USING (codigo_interno);

ALTER TABLE detalle_pedido ENABLE TRIGGER rvw_detalle_pedido_bloqueo;
