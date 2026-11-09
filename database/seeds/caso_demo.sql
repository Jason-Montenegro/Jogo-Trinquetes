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
  ('VJS-001', 'https://placehold.co/500x500/003791/FFFFFF?text=God%20of%20War%20Ragnar%C3%B6k%20%28PS5%29', 'God of War Ragnarök (PS5)', TRUE),
  ('VJS-001', 'https://placehold.co/500x500/003791/FFFFFF?text=God%20of%20War%20Ragnar%C3%B6k%20%28PS5%29%20-%20vista%202', 'God of War Ragnarök (PS5) - vista 2', FALSE),
  ('VJS-001', 'https://placehold.co/500x500/003791/FFFFFF?text=God%20of%20War%20Ragnar%C3%B6k%20%28PS5%29%20-%20vista%203', 'God of War Ragnarök (PS5) - vista 3', FALSE),
  ('VJS-002', 'https://placehold.co/500x500/003791/FFFFFF?text=Marvel%27s%20Spider-Man%202%20%28PS5%29', 'Marvel''s Spider-Man 2 (PS5)', TRUE),
  ('VJS-002', 'https://placehold.co/500x500/003791/FFFFFF?text=Marvel%27s%20Spider-Man%202%20%28PS5%29%20-%20vista%202', 'Marvel''s Spider-Man 2 (PS5) - vista 2', FALSE),
  ('VJS-003', 'https://placehold.co/500x500/003791/FFFFFF?text=Astro%20Bot%20%28PS5%29', 'Astro Bot (PS5)', TRUE),
  ('VJS-004', 'https://placehold.co/500x500/E60012/FFFFFF?text=The%20Legend%20of%20Zelda%3A%20Tears%20of%20the%20Kingdom%20%28Switch%29', 'The Legend of Zelda: Tears of the Kingdom (Switch)', TRUE),
  ('VJS-004', 'https://placehold.co/500x500/E60012/FFFFFF?text=The%20Legend%20of%20Zelda%3A%20Tears%20of%20the%20Kingdom%20%28Switch%29%20-%20vista%202', 'The Legend of Zelda: Tears of the Kingdom (Switch) - vista 2', FALSE),
  ('VJS-004', 'https://placehold.co/500x500/E60012/FFFFFF?text=The%20Legend%20of%20Zelda%3A%20Tears%20of%20the%20Kingdom%20%28Switch%29%20-%20vista%203', 'The Legend of Zelda: Tears of the Kingdom (Switch) - vista 3', FALSE),
  ('VJS-005', 'https://placehold.co/500x500/E60012/FFFFFF?text=Mario%20Kart%208%20Deluxe%20%28Switch%29', 'Mario Kart 8 Deluxe (Switch)', TRUE),
  ('VJS-006', 'https://placehold.co/500x500/E60012/FFFFFF?text=Super%20Mario%20Bros.%20Wonder%20%28Switch%29', 'Super Mario Bros. Wonder (Switch)', TRUE),
  ('LEG-001', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Star%20Wars%20Halc%C3%B3n%20Milenario%2075375', 'LEGO Star Wars Halcón Milenario 75375', TRUE),
  ('LEG-001', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Star%20Wars%20Halc%C3%B3n%20Milenario%2075375%20-%20vista%202', 'LEGO Star Wars Halcón Milenario 75375 - vista 2', FALSE),
  ('LEG-002', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Icons%20Ramo%20de%20Flores%2010280', 'LEGO Icons Ramo de Flores 10280', TRUE),
  ('LEG-003', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Harry%20Potter%20Castillo%20de%20Hogwarts%2076419', 'LEGO Harry Potter Castillo de Hogwarts 76419', TRUE),
  ('TCD-001', 'https://placehold.co/500x500/FFCB05/FFFFFF?text=Pok%C3%A9mon%20TCG%20Elite%20Trainer%20Box%20151', 'Pokémon TCG Elite Trainer Box 151', TRUE),
  ('TCD-002', 'https://placehold.co/500x500/FFCB05/FFFFFF?text=Pok%C3%A9mon%20TCG%20Tin%20Charizard%20ex', 'Pokémon TCG Tin Charizard ex', TRUE),
  ('TCD-003', 'https://placehold.co/500x500/FFCB05/FFFFFF?text=Pok%C3%A9mon%20TCG%20Booster%20Box%20Fuerzas%20Temporales', 'Pokémon TCG Booster Box Fuerzas Temporales', TRUE),
  ('TCD-004', 'https://placehold.co/500x500/6A0DAD/FFFFFF?text=Yu-Gi-Oh%21%2025th%20Anniversary%20Tin%3A%20Dueling%20Heroes', 'Yu-Gi-Oh! 25th Anniversary Tin: Dueling Heroes', TRUE),
  ('TCD-005', 'https://placehold.co/500x500/6A0DAD/FFFFFF?text=Yu-Gi-Oh%21%20Structure%20Deck%3A%20Albaz%20Strike', 'Yu-Gi-Oh! Structure Deck: Albaz Strike', TRUE),
  ('TCD-006', 'https://placehold.co/500x500/6A0DAD/FFFFFF?text=Yu-Gi-Oh%21%20Booster%20Box%20Phantom%20Nightmare', 'Yu-Gi-Oh! Booster Box Phantom Nightmare', TRUE);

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

-- the unit price is the product price with tax when the order was placed
INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido)
VALUES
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
  ('JT-2026-006', 'LEG-003', 3, 260.67, TRUE),
  ('JT-2026-006', 'TCD-001', 1, 86.17, FALSE);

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
