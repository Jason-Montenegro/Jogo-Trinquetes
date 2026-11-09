-- products sold out, low on stock, at their threshold and with normal stock
-- admin: admin_bodega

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
  ('VJS-001', 'Final Fantasy XVI (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 49.99, 20.00, 0, 5, FALSE, TRUE),  -- sold out, no back orders
  ('VJS-002', 'Metroid Prime Remastered (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 39.99, 20.00, 0, 5, TRUE, TRUE),  -- sold out, sold back to back
  ('LEG-001', 'LEGO Marvel Hulkbuster 76210', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 549.99, 18.00, 1, 5, FALSE, TRUE),  -- 1 unit left
  ('TCD-001', 'Pokémon TCG Colección Premium Mew', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 39.99, 35.00, 2, 5, FALSE, TRUE),  -- 2 units left
  ('TCD-002', 'Yu-Gi-Oh! Structure Deck: Albaz Strike', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 9.99, 35.00, 4, 5, FALSE, TRUE),  -- 4 units left
  ('VJS-003', 'Astro Bot (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 59.99, 20.00, 5, 5, FALSE, TRUE),  -- 5 units, no longer low on the admin card
  ('VJS-004', 'Pikmin 4 (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 8, 10, FALSE, TRUE),  -- 8 units, below its threshold of 10
  ('LEG-002', 'LEGO City Estación de Bomberos 60320', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 109.99, 18.00, 8, 8, FALSE, TRUE),  -- 8 units, right at its threshold
  ('TCD-003', 'Pokémon TCG Booster Box Fuerzas Temporales', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 143.64, 35.00, 40, 10, FALSE, TRUE),  -- normal stock
  ('TCD-004', 'Yu-Gi-Oh! Booster Box Phantom Nightmare', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 89.99, 35.00, 20, 5, FALSE, TRUE),  -- normal stock
  ('VJS-005', 'Returnal (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 34.99, 20.00, 0, 5, FALSE, FALSE),  -- sold out and inactive
  ('LEG-003', 'LEGO Ideas Casa del Árbol 21318', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 249.99, 18.00, 0, 5, TRUE, TRUE);  -- sold out, sold back to back

-- every product needs a category, a trigger checks it on commit
INSERT INTO clasifica (codigo_interno, nombre_categoria)
VALUES
  ('VJS-001', 'Videojuegos'),
  ('VJS-002', 'Videojuegos'),
  ('LEG-001', 'Legos'),
  ('TCD-001', 'Trading Cards'),
  ('TCD-002', 'Trading Cards'),
  ('VJS-003', 'Videojuegos'),
  ('VJS-004', 'Videojuegos'),
  ('LEG-002', 'Legos'),
  ('TCD-003', 'Trading Cards'),
  ('TCD-004', 'Trading Cards'),
  ('VJS-005', 'Videojuegos'),
  ('LEG-003', 'Legos');

INSERT INTO imagen_producto (codigo_interno, url, alt_text, es_principal)
VALUES
  ('VJS-001', 'https://placehold.co/500x500/003791/FFFFFF?text=Final%20Fantasy%20XVI%20%28PS5%29', 'Final Fantasy XVI (PS5)', TRUE),
  ('VJS-002', 'https://placehold.co/500x500/E60012/FFFFFF?text=Metroid%20Prime%20Remastered%20%28Switch%29', 'Metroid Prime Remastered (Switch)', TRUE),
  ('LEG-001', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Marvel%20Hulkbuster%2076210', 'LEGO Marvel Hulkbuster 76210', TRUE),
  ('TCD-001', 'https://placehold.co/500x500/FFCB05/FFFFFF?text=Pok%C3%A9mon%20TCG%20Colecci%C3%B3n%20Premium%20Mew', 'Pokémon TCG Colección Premium Mew', TRUE),
  ('TCD-002', 'https://placehold.co/500x500/6A0DAD/FFFFFF?text=Yu-Gi-Oh%21%20Structure%20Deck%3A%20Albaz%20Strike', 'Yu-Gi-Oh! Structure Deck: Albaz Strike', TRUE),
  ('VJS-003', 'https://placehold.co/500x500/003791/FFFFFF?text=Astro%20Bot%20%28PS5%29', 'Astro Bot (PS5)', TRUE),
  ('VJS-004', 'https://placehold.co/500x500/E60012/FFFFFF?text=Pikmin%204%20%28Switch%29', 'Pikmin 4 (Switch)', TRUE),
  ('LEG-002', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20City%20Estaci%C3%B3n%20de%20Bomberos%2060320', 'LEGO City Estación de Bomberos 60320', TRUE),
  ('TCD-003', 'https://placehold.co/500x500/FFCB05/FFFFFF?text=Pok%C3%A9mon%20TCG%20Booster%20Box%20Fuerzas%20Temporales', 'Pokémon TCG Booster Box Fuerzas Temporales', TRUE),
  ('TCD-004', 'https://placehold.co/500x500/6A0DAD/FFFFFF?text=Yu-Gi-Oh%21%20Booster%20Box%20Phantom%20Nightmare', 'Yu-Gi-Oh! Booster Box Phantom Nightmare', TRUE),
  ('VJS-005', 'https://placehold.co/500x500/003791/FFFFFF?text=Returnal%20%28PS5%29', 'Returnal (PS5)', TRUE),
  ('LEG-003', 'https://placehold.co/500x500/D4AA00/FFFFFF?text=LEGO%20Ideas%20Casa%20del%20%C3%81rbol%2021318', 'LEGO Ideas Casa del Árbol 21318', TRUE);

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES
  ('admin_bodega', 'admin@bodega.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES
  ('admin_bodega');

-- the stock of each product matches its entries minus its exits

INSERT INTO actualizacion_stock (codigo_interno, operacion, cantidad, fecha_actualizacion, registrado_por)
VALUES
  ('VJS-001', 'Entrada', 10, CURRENT_DATE - 55, 'admin_bodega'),
  ('VJS-001', 'Salida', 6, CURRENT_DATE - 30, 'admin_bodega'),
  ('VJS-001', 'Salida', 4, CURRENT_DATE - 6, 'admin_bodega'),
  ('VJS-002', 'Entrada', 8, CURRENT_DATE - 50, 'admin_bodega'),
  ('VJS-002', 'Salida', 8, CURRENT_DATE - 12, 'admin_bodega'),
  ('LEG-001', 'Entrada', 3, CURRENT_DATE - 40, 'admin_bodega'),
  ('LEG-001', 'Salida', 2, CURRENT_DATE - 10, 'admin_bodega'),
  ('TCD-001', 'Entrada', 12, CURRENT_DATE - 45, 'admin_bodega'),
  ('TCD-001', 'Salida', 10, CURRENT_DATE - 8, 'admin_bodega'),
  ('TCD-002', 'Entrada', 20, CURRENT_DATE - 35, 'admin_bodega'),
  ('TCD-002', 'Salida', 16, CURRENT_DATE - 4, 'admin_bodega'),
  ('VJS-003', 'Entrada', 9, CURRENT_DATE - 30, 'admin_bodega'),
  ('VJS-003', 'Salida', 4, CURRENT_DATE - 3, 'admin_bodega'),
  ('VJS-004', 'Entrada', 15, CURRENT_DATE - 25, 'admin_bodega'),
  ('VJS-004', 'Salida', 7, CURRENT_DATE - 5, 'admin_bodega'),
  ('LEG-002', 'Entrada', 10, CURRENT_DATE - 20, 'admin_bodega'),
  ('LEG-002', 'Salida', 2, CURRENT_DATE - 2, 'admin_bodega'),
  ('TCD-003', 'Entrada', 30, CURRENT_DATE - 50, 'admin_bodega'),
  ('TCD-003', 'Entrada', 20, CURRENT_DATE - 15, 'admin_bodega'),
  ('TCD-003', 'Salida', 10, CURRENT_DATE - 3, 'admin_bodega'),
  ('TCD-004', 'Entrada', 24, CURRENT_DATE - 40, 'admin_bodega'),
  ('TCD-004', 'Salida', 4, CURRENT_DATE - 1, 'admin_bodega'),
  ('VJS-005', 'Entrada', 5, CURRENT_DATE - 60, 'admin_bodega'),
  ('VJS-005', 'Salida', 5, CURRENT_DATE - 20, 'admin_bodega'),
  ('LEG-003', 'Entrada', 2, CURRENT_DATE - 15, 'admin_bodega'),
  ('LEG-003', 'Salida', 2, CURRENT_DATE - 1, 'admin_bodega');
