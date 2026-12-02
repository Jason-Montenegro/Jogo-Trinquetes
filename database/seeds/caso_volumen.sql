-- 501 products, 5 000 clients, 100 000 orders and 300 000 order lines to test
-- pagination, response times and query plans with a realistic volume
-- admin: admin_volumen; clients: cliente_0001 to cliente_5000

\ir comun/preambulo.sql

INSERT INTO categoria (nombre_categoria, abreviatura, costo_importacion, margen_ganancia)
VALUES
  ('Videojuegos', 'VJS', 20.00, 20.00),
  ('Legos', 'LEG', 15.00, 18.00),
  ('Trading Cards', 'TCD', 13.00, 35.00);

-- 167 products per category, from VJS-001 to TCD-167
-- every 7th one is sold back to back and every 25th one is inactive
INSERT INTO producto (codigo_interno, nombre, descripcion, costo_importacion, costo_item,
                      margen_ganancia, cantidad_disponible, umbral_stock,
                      permite_contra_pedido, activo)
SELECT abreviatura || '-' || lpad(n::text, 3, '0'),
       'Producto de prueba ' || abreviatura || ' ' || n,
       'Producto generado para pruebas de volumen.',
       costo_importacion, 9.99 + n, margen_ganancia, n % 50, 5, n % 7 = 0, n % 25 <> 0
FROM categoria, generate_series(1, 167) AS n
WHERE abreviatura IN ('VJS', 'LEG', 'TCD');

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
SELECT 'cliente_' || lpad(n::text, 4, '0'), 'cliente' || n || '@volumen.test', :'hash_prueba'
FROM generate_series(1, 5000) AS n;

INSERT INTO cliente (nombre_usuario, identificacion, nombre_completo, telefono, nombre_categoria_cliente)
SELECT 'cliente_' || lpad(n::text, 4, '0'), '9-0000-' || lpad(n::text, 4, '0'),
       'Cliente de Prueba ' || n, '8000-' || lpad(n::text, 4, '0'), 'regular'
FROM generate_series(1, 5000) AS n;

-- about 137 orders a day over the last two years (dias = days since the order)
-- the newest orders are still open and the older ones are delivered,
-- except every 10th one, which was cancelled
-- every 20th order goes to cliente_0001..cliente_0010, so those ten have ~520
-- orders each and the rest have 20: a few heavy buyers, like a real store
INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, fecha_entrega, estado,
                    metodo_pago, nombre_canton, nombre_distrito, senias)
SELECT 'JT-2026-' || lpad(n::text, 6, '0'),
       'cliente_' || lpad((CASE WHEN n % 20 = 1 THEN n / 20 % 10 + 1
                                ELSE n % 5000 + 1 END)::text, 4, '0'),
       CURRENT_DATE - dias,
       CASE WHEN dias >= 20 AND n % 10 <> 0 THEN CURRENT_DATE - dias + 2 END,
       CASE
         WHEN dias < 5 THEN 'Pendiente'
         WHEN dias < 10 THEN 'En proceso'
         WHEN dias < 20 THEN 'Enviado'
         WHEN n % 10 = 0 THEN 'Cancelado'
         ELSE 'Entregado'
       END,
       'Tarjeta', 'San José', 'Carmen', 'Dirección de prueba ' || n
FROM generate_series(1, 100000) AS n,
     LATERAL (SELECT (100000 - n) / 137 AS dias) AS d;

-- these orders were already shipped, delivered or cancelled, and lines can no longer be
-- added to them (rvw_detalle_pedido_bloqueo); the check is off while their lines load
ALTER TABLE detalle_pedido DISABLE TRIGGER rvw_detalle_pedido_bloqueo;

-- each order buys one product of each category; the unit price and cost follow the
-- same steps as calculateProductPrice: cost plus importation, plus margin, plus 13 % tax
INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, contra_pedido,
                            costo_unitario, nombre_producto, nombre_categoria)
SELECT 'JT-2026-' || lpad(n::text, 6, '0'), p.codigo_interno, 1 + n % 3,
       round(round(round(p.costo_item * (1 + p.costo_importacion / 100), 2)
                   * (1 + p.margen_ganancia / 100), 2) * 1.13, 2),
       FALSE,
       round(p.costo_item * (1 + p.costo_importacion / 100), 2),
       p.nombre, cl.nombre_categoria
FROM generate_series(1, 100000) AS n
CROSS JOIN (VALUES ('VJS'), ('LEG'), ('TCD')) AS c(abreviatura)
JOIN producto AS p
  ON p.codigo_interno = c.abreviatura || '-' || lpad((n % 167 + 1)::text, 3, '0')
JOIN clasifica AS cl ON cl.codigo_interno = p.codigo_interno;

ALTER TABLE detalle_pedido ENABLE TRIGGER rvw_detalle_pedido_bloqueo;

-- refresh the planner statistics so EXPLAIN reflects the new volume
ANALYZE producto, clasifica, imagen_producto, usuario, cliente, pedido, detalle_pedido;