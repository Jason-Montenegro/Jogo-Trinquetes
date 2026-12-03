\ir catalogo.sql

INSERT INTO usuario (nombre_usuario, correo, contrasena)
VALUES ('admin_reportes', 'admin@reportes.test', :'hash_prueba');

INSERT INTO administrador (nombre_usuario)
VALUES ('admin_reportes');

INSERT INTO usuario (nombre_usuario, correo, contrasena)
SELECT 'reporte_' || n, 'reporte' || n || '@reportes.test', :'hash_prueba'
FROM generate_series(1, 36) AS n;

INSERT INTO cliente (nombre_usuario, identificacion, nombre_completo, telefono, nombre_categoria_cliente)
SELECT 'reporte_' || n, '9-1000-' || lpad(n::text, 4, '0'),
       'Cliente Reportes ' || n, '8000-' || lpad(n::text, 4, '0'), 'regular'
FROM generate_series(1, 36) AS n;

INSERT INTO pedido (numero_guia, nombre_usuario, fecha_solicitud, estado,
                    metodo_pago, nombre_canton, nombre_distrito, senias)
SELECT 'REPORTES-' || lpad(n::text, 3, '0'), 'reporte_' || ((n - 1) % 36 + 1),
       CURRENT_DATE - (n - 1) / 2,
       CASE WHEN n % 19 = 0 THEN 'Cancelado' WHEN n <= 12 THEN 'Pendiente' ELSE 'Entregado' END,
       'Tarjeta', 'San José', 'Carmen', 'Dirección de prueba ' || n
FROM generate_series(1, 240) AS n;

-- these orders were already shipped, delivered or cancelled, and lines can no longer be
-- added to them (rvw_detalle_pedido_bloqueo); the check is off while their lines load
ALTER TABLE detalle_pedido DISABLE TRIGGER rvw_detalle_pedido_bloqueo;

WITH productos AS (
  SELECT p.*, c.nombre_categoria, row_number() OVER (PARTITION BY c.nombre_categoria ORDER BY p.codigo_interno) AS posicion,
         count(*) OVER (PARTITION BY c.nombre_categoria) AS total
  FROM producto p
  JOIN clasifica c USING (codigo_interno)
)
INSERT INTO detalle_pedido (numero_guia, codigo_interno, cantidad, precio_unitario, unidades_reservadas,
                            costo_unitario, nombre_producto, nombre_categoria)
SELECT 'REPORTES-' || lpad(n::text, 3, '0'), p.codigo_interno, 1 + n % 3,
       round(round(round(p.costo_item * (1 + coalesce(p.costo_importacion, 0) / 100), 2)
                   * (1 + p.margen_ganancia / 100), 2) * 1.13, 2),
       1 + n % 3,
       round(p.costo_item * (1 + coalesce(p.costo_importacion, 0) / 100), 2),
       p.nombre, p.nombre_categoria
FROM generate_series(1, 240) AS n
JOIN productos p ON p.posicion = (n - 1) % p.total + 1;

ALTER TABLE detalle_pedido ENABLE TRIGGER rvw_detalle_pedido_bloqueo;

UPDATE producto
SET umbral_stock = 5,
    cantidad_disponible = CASE WHEN codigo_interno IN (
      SELECT min(codigo_interno) FROM clasifica GROUP BY nombre_categoria
    ) THEN 3 ELSE 20 END;

WITH producto_vendido AS (
  SELECT d.codigo_interno
  FROM detalle_pedido d
  WHERE d.codigo_interno IS NOT NULL
  GROUP BY d.codigo_interno
  ORDER BY count(*) DESC, d.codigo_interno
  LIMIT 1
)
UPDATE categoria c
SET margen_ganancia = c.margen_ganancia + 5
WHERE c.nombre_categoria = (
  SELECT cl.nombre_categoria
  FROM clasifica cl
  JOIN producto_vendido pv USING (codigo_interno)
  ORDER BY cl.nombre_categoria
  LIMIT 1
);

WITH producto_vendido AS (
  SELECT d.codigo_interno
  FROM detalle_pedido d
  WHERE d.codigo_interno IS NOT NULL
  GROUP BY d.codigo_interno
  ORDER BY count(*) DESC, d.codigo_interno
  LIMIT 1
)
UPDATE producto p
SET costo_item = p.costo_item + 1,
    margen_ganancia = p.margen_ganancia + 5
FROM producto_vendido pv
WHERE p.codigo_interno = pv.codigo_interno;
