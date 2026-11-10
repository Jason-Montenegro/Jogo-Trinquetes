-- active and inactive categories, with and without products
-- admin: admin_categorias

\ir comun/preambulo.sql

-- Figuras is inactive with products, Accesorios and Peluches have none

INSERT INTO categoria (nombre_categoria, abreviatura, costo_importacion, margen_ganancia, activo)
VALUES
  ('Videojuegos', 'VJS', 20.00, 20.00, TRUE),
  ('Legos', 'LEG', 15.00, 18.00, TRUE),
  ('Trading Cards', 'TCD', 13.00, 35.00, TRUE),
  ('Figuras', 'FIG', 12.00, 30.00, FALSE),
  ('Accesorios', 'ACC', 18.00, 25.00, TRUE),
  ('Peluches', 'PEL', 10.00, 40.00, FALSE);

-- the percentages are copied from the category, like the app does
INSERT INTO producto (codigo_interno, nombre, descripcion, costo_importacion, costo_item,
                      margen_ganancia, cantidad_disponible, umbral_stock,
                      permite_contra_pedido, activo)
VALUES
  ('VJS-001', 'Stellar Blade (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 69.99, 20.00, 10, 5, FALSE, TRUE),
  ('VJS-002', 'Kirby y la Tierra Olvidada (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 8, 5, FALSE, TRUE),
  ('VJS-003', 'Super Smash Bros. Ultimate (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 0, 5, FALSE, FALSE),  -- inactive in an active category
  ('LEG-001', 'LEGO Minecraft La Mina 21180', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 39.99, 18.00, 12, 5, FALSE, TRUE),
  ('LEG-002', 'LEGO Creator Casa en la Playa 31139', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 39.99, 18.00, 7, 5, FALSE, TRUE),
  ('TCD-001', 'Pokémon TCG Mazo de Batalla Pikachu ex', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 14.99, 35.00, 25, 5, FALSE, TRUE),
  ('TCD-002', 'Yu-Gi-Oh! Legendary Duelists: Soulburning Volcano', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 19.99, 35.00, 18, 5, FALSE, TRUE),
  ('FIG-001', 'Figura amiibo Link (Tears of the Kingdom)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 12.00, 24.99, 30.00, 9, 5, FALSE, TRUE),
  ('FIG-002', 'Figura Pikachu de vinil 15 cm', 'Producto sellado del juego de cartas coleccionables Pokémon.', 12.00, 19.99, 30.00, 14, 5, FALSE, TRUE),
  ('FIG-003', 'Figura Mago Oscuro 20 cm', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 12.00, 44.99, 30.00, 4, 5, FALSE, TRUE);

-- every product needs a category, a trigger checks it on commit
INSERT INTO clasifica (codigo_interno, nombre_categoria)
VALUES
  ('VJS-001', 'Videojuegos'),
  ('VJS-002', 'Videojuegos'),
  ('VJS-003', 'Videojuegos'),
  ('LEG-001', 'Legos'),
  ('LEG-002', 'Legos'),
  ('TCD-001', 'Trading Cards'),
  ('TCD-002', 'Trading Cards'),
  ('FIG-001', 'Figuras'),
  ('FIG-002', 'Figuras'),
  ('FIG-003', 'Figuras');

INSERT INTO imagen_producto (codigo_interno, url, alt_text, es_principal)
VALUES
  ('VJS-001', '/uploads/products/stellar-blade-ps5.webp', 'Stellar Blade (PS5)', TRUE),
  ('VJS-002', '/uploads/products/kirby-y-la-tierra-olvidada-switch.webp', 'Kirby y la Tierra Olvidada (Switch)', TRUE),
  ('VJS-003', '/uploads/products/super-smash-bros-ultimate-switch.webp', 'Super Smash Bros. Ultimate (Switch)', TRUE),
  ('LEG-001', '/uploads/products/lego-minecraft-la-mina-21180.webp', 'LEGO Minecraft La Mina 21180', TRUE),
  ('LEG-002', '/uploads/products/lego-creator-casa-en-la-playa-31139.webp', 'LEGO Creator Casa en la Playa 31139', TRUE),
  ('TCD-001', '/uploads/products/pokemon-tcg-mazo-de-batalla-pikachu-ex.webp', 'Pokémon TCG Mazo de Batalla Pikachu ex', TRUE),
  ('TCD-002', '/uploads/products/yu-gi-oh-legendary-duelists-soulburning-volcano.webp', 'Yu-Gi-Oh! Legendary Duelists: Soulburning Volcano', TRUE),
  ('FIG-001', '/uploads/products/figura-amiibo-link-tears-of-the-kingdom.webp', 'Figura amiibo Link (Tears of the Kingdom)', TRUE),
  ('FIG-002', '/uploads/products/figura-pikachu-de-vinil-15-cm.webp', 'Figura Pikachu de vinil 15 cm', TRUE),
  ('FIG-003', '/uploads/products/figura-mago-oscuro-20-cm.webp', 'Figura Mago Oscuro 20 cm', TRUE);

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES
  ('admin_categorias', 'admin@categorias.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES
  ('admin_categorias');
