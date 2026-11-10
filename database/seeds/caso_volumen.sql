-- 300 products, 40 clients and 400 orders to test pagination and response times
-- admin: admin_volumen; clients: cliente_001 to cliente_040

\ir comun/preambulo.sql

INSERT INTO categoria (nombre_categoria, abreviatura, costo_importacion, margen_ganancia)
VALUES
  ('Videojuegos', 'VJS', 20.00, 20.00),
  ('Legos', 'LEG', 15.00, 18.00),
  ('Trading Cards', 'TCD', 13.00, 35.00);

-- 100 products per category, from VJS-001 to TCD-100
-- every 7th one is sold back to back and every 25th one is inactive
INSERT INTO producto (codigo_interno, nombre, descripcion, costo_importacion, costo_item,
                      margen_ganancia, cantidad_disponible, umbral_stock,
                      permite_contra_pedido, activo)
SELECT abreviatura || '-' || lpad(n::text, 3, '0'),
       'Producto de prueba ' || abreviatura || ' ' || n,
       'Producto generado para pruebas de volumen.',
       costo_importacion, 9.99 + n, margen_ganancia, n % 50, 5, n % 7 = 0, n % 25 <> 0
FROM categoria, generate_series(1, 100) AS n;

INSERT INTO clasifica (codigo_interno, nombre_categoria)
SELECT codigo_interno, nombre_categoria
FROM producto JOIN categoria ON codigo_interno LIKE abreviatura || '-%';

INSERT INTO imagen_producto (codigo_interno, url, alt_text, es_principal)
SELECT codigo_interno, 'https://placehold.co/500x500/1D3557/FFFFFF?text=' || codigo_interno, nombre, TRUE
FROM producto;

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES ('admin_volumen', 'admin@volumen.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES ('admin_volumen');

INSERT INTO usuario (nombre_usuario, correo, contrasena)
SELECT 'cliente_' || lpad(n::text, 3, '0'), 'cliente' || n || '@volumen.test', :'hash_prueba'
FROM generate_series(1, 40) AS n;

INSERT INTO cliente (nombre_usuario, identificacion, nombre_completo, telefono, nombre_categoria_cliente)
SELECT 'cliente_' || lpad(n::text, 3, '0'), '9-0000-' || lpad(n::text, 4, '0'),
       'Cliente de Prueba ' || n, '8000-' || lpad(n::text, 4, '0'), 'regular'
FROM generate_series(1, 40) AS n;

-- the newest orders are still open and the older ones are delivered,
-- except every 10th one, which was cancelled
INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, fecha_entrega, estado,
                    metodo_pago, nombre_canton, nombre_distrito, senias)
SELECT 'JT-2026-' || lpad(n::text, 3, '0'),
       'cliente_' || lpad((n % 40 + 1)::text, 3, '0'),
       CURRENT_DATE - (400 - n),
       CASE WHEN 400 - n >= 20 AND n % 10 <> 0 THEN CURRENT_DATE - (400 - n) + 2 END,
       CASE
         WHEN 400 - n < 5 THEN 'Pendiente'
         WHEN 400 - n < 10 THEN 'En proceso'
         WHEN 400 - n < 20 THEN 'Enviado'
         WHEN n % 10 = 0 THEN 'Cancelado'
         ELSE 'Entregado'
       END,
       'Tarjeta', 'San José', 'Carmen', 'Dirección de prueba ' || n
FROM generate_series(1, 400) AS n;

-- each order buys one product of each category; the unit price follows the same
-- steps as calculateProductPrice: cost plus importation, plus margin, plus 13 % tax
INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido)
SELECT 'JT-2026-' || lpad(n::text, 3, '0'), codigo_interno, 1 + n % 3,
       round(round(round(costo_item * (1 + costo_importacion / 100), 2)
                   * (1 + margen_ganancia / 100), 2) * 1.13, 2),
       FALSE
FROM generate_series(1, 400) AS n
JOIN producto ON codigo_interno IN ('VJS-' || lpad((n % 100 + 1)::text, 3, '0'),
                                    'LEG-' || lpad((n % 100 + 1)::text, 3, '0'),
                                    'TCD-' || lpad((n % 100 + 1)::text, 3, '0'));
