-- deleted products that still appear in orders and stock history, and an inactive one
-- admin: admin_historial, who deleted them; clients: nora_alfaro and oscar_leiva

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
  ('VJS-001', 'Horizon Forbidden West (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 39.99, 20.00, 14, 5, FALSE, TRUE),
  ('LEG-001', 'LEGO Technic Bugatti Chiron 42083', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 349.99, 18.00, 2, 5, FALSE, TRUE),
  ('TCD-001', 'Pokémon TCG Sobre Destinos de Paldea', 'Producto sellado del juego de cartas coleccionables Pokémon.', 13.00, 5.99, 35.00, 60, 5, FALSE, TRUE),
  ('VJS-002', 'Pokémon Escarlata (Switch)', 'Videojuego para Nintendo Switch en formato físico, edición estándar.', 20.00, 59.99, 20.00, 6, 5, FALSE, TRUE),  -- deleted below, has orders and stock history
  ('TCD-002', 'Yu-Gi-Oh! Sobre Age of Overlord', 'Producto sellado del juego de cartas coleccionables Yu-Gi-Oh!.', 13.00, 4.49, 35.00, 30, 5, FALSE, TRUE),  -- deleted below, has orders and stock history
  ('LEG-002', 'LEGO City Tren de Carga 60336', 'Set de construcción LEGO original, sellado de fábrica.', 15.00, 189.99, 18.00, 0, 5, FALSE, TRUE),  -- deleted below, nothing references it
  ('VJS-003', 'EA Sports FC 24 (PS5)', 'Videojuego para PlayStation 5 en formato físico, edición estándar.', 20.00, 59.99, 20.00, 9, 5, FALSE, FALSE);  -- inactive, appears in an order

-- every product needs a category, a trigger checks it on commit
INSERT INTO clasifica (codigo_interno, nombre_categoria)
VALUES
  ('VJS-001', 'Videojuegos'),
  ('LEG-001', 'Legos'),
  ('TCD-001', 'Trading Cards'),
  ('VJS-002', 'Videojuegos'),
  ('TCD-002', 'Trading Cards'),
  ('LEG-002', 'Legos'),
  ('VJS-003', 'Videojuegos');

INSERT INTO imagen_producto (codigo_interno, url, alt_text, es_principal)
VALUES
  ('VJS-001', '/uploads/products/horizon-forbidden-west-ps5.webp', 'Horizon Forbidden West (PS5)', TRUE),
  ('LEG-001', '/uploads/products/lego-technic-bugatti-chiron-42083.webp', 'LEGO Technic Bugatti Chiron 42083', TRUE),
  ('TCD-001', '/uploads/products/pokemon-tcg-sobre-destinos-de-paldea.webp', 'Pokémon TCG Sobre Destinos de Paldea', TRUE),
  ('VJS-002', '/uploads/products/pokemon-escarlata-switch.webp', 'Pokémon Escarlata (Switch)', TRUE),
  ('VJS-002', '/uploads/products/pokemon-escarlata-switch-2.webp', 'Pokémon Escarlata (Switch) - vista 2', FALSE),
  ('TCD-002', '/uploads/products/yu-gi-oh-sobre-age-of-overlord.webp', 'Yu-Gi-Oh! Sobre Age of Overlord', TRUE),
  ('LEG-002', '/uploads/products/lego-city-tren-de-carga-60336.webp', 'LEGO City Tren de Carga 60336', TRUE),
  ('VJS-003', '/uploads/products/ea-sports-fc-24-ps5.webp', 'EA Sports FC 24 (PS5)', TRUE);

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES
  ('admin_historial', 'admin@historial.test', :'hash_prueba'),
  ('nora_alfaro', 'nora@historial.test', :'hash_prueba'),
  ('oscar_leiva', 'oscar@historial.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES
  ('admin_historial');

INSERT INTO cliente (nombre_usuario, identificacion, nombre_completo, telefono, nombre_categoria_cliente)
VALUES
  ('nora_alfaro', '7-0707-0707', 'Nora Alfaro Segura', '8707-1111', 'frecuente'),
  ('oscar_leiva', '8-0808-0808', 'Óscar Leiva Durán', '8808-2222', 'regular');

INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, fecha_entrega, estado,
                    metodo_pago, nombre_canton, nombre_distrito, senias)
VALUES
  ('JT-2026-001', 'nora_alfaro', CURRENT_DATE - 40, CURRENT_DATE - 37, 'Entregado', 'Tarjeta', 'San José', 'Carmen', 'Avenida 2, edificio azul, apartamento 4B'),
  ('JT-2026-002', 'oscar_leiva', CURRENT_DATE - 25, CURRENT_DATE - 23, 'Entregado', 'SINPE', 'Alajuela', 'Alajuela', 'Del parque central 100 m norte y 50 m este'),
  ('JT-2026-003', 'nora_alfaro', CURRENT_DATE - 12, NULL, 'Enviado', 'Transferencia', 'Montes de Oca', 'San Pedro', 'Frente a la Universidad de Costa Rica, casa 12'),
  ('JT-2026-004', 'oscar_leiva', CURRENT_DATE - 3, NULL, 'Pendiente', 'Efectivo', 'Cartago', 'Oriental', 'Costado norte de la Basílica de los Ángeles');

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
  ('JT-2026-001', 'VJS-002', 1, 97.62, FALSE),
  ('JT-2026-001', 'VJS-001', 1, 65.08, FALSE),
  ('JT-2026-002', 'VJS-002', 2, 97.62, FALSE),
  ('JT-2026-002', 'TCD-002', 4, 7.73, FALSE),
  ('JT-2026-003', 'VJS-003', 1, 97.62, FALSE),
  ('JT-2026-003', 'TCD-001', 6, 10.33, FALSE),
  ('JT-2026-004', 'TCD-002', 2, 7.73, FALSE),
  ('JT-2026-004', 'LEG-001', 1, 536.68, FALSE)
) AS l (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido)
JOIN producto AS p USING (codigo_interno)
JOIN clasifica AS c USING (codigo_interno);

ALTER TABLE detalle_pedido ENABLE TRIGGER rvw_detalle_pedido_bloqueo;

INSERT INTO actualizacion_stock (codigo_interno, operacion, cantidad, fecha_actualizacion, registrado_por)
VALUES
  ('VJS-002', 'Entrada', 10, CURRENT_DATE - 45, 'admin_historial'),
  ('VJS-002', 'Salida', 1, CURRENT_DATE - 20, 'admin_historial'),
  ('TCD-002', 'Entrada', 40, CURRENT_DATE - 30, 'admin_historial'),
  ('TCD-002', 'Salida', 4, CURRENT_DATE - 10, 'admin_historial'),
  ('LEG-001', 'Entrada', 3, CURRENT_DATE - 50, 'admin_historial'),
  ('LEG-001', 'Salida', 1, CURRENT_DATE - 5, 'admin_historial');

-- permanent deletion, same steps as ProductRepository.remove: archive the product,
-- move its stock history and order lines to the archive, then delete it
INSERT INTO producto_eliminado (codigo_interno, codigo_externo, nombre, descripcion,
                                costo_importacion, costo_item, margen_ganancia,
                                cantidad_disponible, umbral_stock, permite_contra_pedido,
                                activo, fecha_creacion, categorias, imagenes, eliminado_por)
SELECT codigo_interno, codigo_externo, nombre, descripcion,
       costo_importacion, costo_item, margen_ganancia,
       cantidad_disponible, umbral_stock, permite_contra_pedido,
       activo, fecha_creacion, '["Videojuegos"]',
       '[{"url": "/uploads/products/pokemon-escarlata-switch.webp", "altText": "Pokémon Escarlata (Switch)", "isPrimary": true}, {"url": "/uploads/products/pokemon-escarlata-switch-2.webp", "altText": "Pokémon Escarlata (Switch) - vista 2", "isPrimary": false}]',
       'admin_historial'
FROM producto WHERE codigo_interno = 'VJS-002';

INSERT INTO producto_eliminado (codigo_interno, codigo_externo, nombre, descripcion,
                                costo_importacion, costo_item, margen_ganancia,
                                cantidad_disponible, umbral_stock, permite_contra_pedido,
                                activo, fecha_creacion, categorias, imagenes, eliminado_por)
SELECT codigo_interno, codigo_externo, nombre, descripcion,
       costo_importacion, costo_item, margen_ganancia,
       cantidad_disponible, umbral_stock, permite_contra_pedido,
       activo, fecha_creacion, '["Trading Cards"]',
       '[{"url": "/uploads/products/yu-gi-oh-sobre-age-of-overlord.webp", "altText": "Yu-Gi-Oh! Sobre Age of Overlord", "isPrimary": true}]',
       'admin_historial'
FROM producto WHERE codigo_interno = 'TCD-002';

INSERT INTO producto_eliminado (codigo_interno, codigo_externo, nombre, descripcion,
                                costo_importacion, costo_item, margen_ganancia,
                                cantidad_disponible, umbral_stock, permite_contra_pedido,
                                activo, fecha_creacion, categorias, imagenes, eliminado_por)
SELECT codigo_interno, codigo_externo, nombre, descripcion,
       costo_importacion, costo_item, margen_ganancia,
       cantidad_disponible, umbral_stock, permite_contra_pedido,
       activo, fecha_creacion, '["Legos"]',
       '[{"url": "/uploads/products/lego-city-tren-de-carga-60336.webp", "altText": "LEGO City Tren de Carga 60336", "isPrimary": true}]',
       'admin_historial'
FROM producto WHERE codigo_interno = 'LEG-002';

UPDATE actualizacion_stock SET id_producto_eliminado = producto_eliminado.id
FROM producto_eliminado
WHERE actualizacion_stock.codigo_interno = producto_eliminado.codigo_interno;

UPDATE detalle_pedido SET id_producto_eliminado = producto_eliminado.id
FROM producto_eliminado
WHERE detalle_pedido.codigo_interno = producto_eliminado.codigo_interno;

-- ON DELETE SET NULL empties codigo_interno in the archived rows
DELETE FROM producto WHERE codigo_interno IN ('VJS-002', 'TCD-002', 'LEG-002');
