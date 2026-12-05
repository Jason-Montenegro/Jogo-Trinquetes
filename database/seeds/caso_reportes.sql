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

UPDATE producto_estado_inventario
SET fecha = (CURRENT_DATE - 120)::timestamp AT TIME ZONE 'America/Costa_Rica';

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

CREATE TEMP TABLE producto_ranking AS
SELECT d.codigo_interno,
       row_number() OVER (ORDER BY count(*) DESC, d.codigo_interno) AS posicion
FROM detalle_pedido d
WHERE d.codigo_interno IS NOT NULL
GROUP BY d.codigo_interno;

UPDATE producto p
SET activo = false
FROM producto_ranking r
WHERE p.codigo_interno = r.codigo_interno
  AND r.posicion = 2;

INSERT INTO producto_eliminado (codigo_interno, codigo_externo, nombre, descripcion,
                                costo_importacion, costo_item, margen_ganancia,
                                cantidad_disponible, umbral_stock, permite_contra_pedido,
                                activo, fecha_creacion, categorias, imagenes, eliminado_por)
SELECT p.codigo_interno, p.codigo_externo, p.nombre, p.descripcion,
       p.costo_importacion, p.costo_item, p.margen_ganancia,
       p.cantidad_disponible, p.umbral_stock, p.permite_contra_pedido,
       p.activo, p.fecha_creacion,
       coalesce((SELECT jsonb_agg(c.nombre_categoria ORDER BY c.nombre_categoria)
                 FROM clasifica c
                 WHERE c.codigo_interno = p.codigo_interno), '[]'::jsonb),
       coalesce((SELECT jsonb_agg(jsonb_build_object('url', i.url, 'altText', i.alt_text,
                                                     'isPrimary', i.es_principal)
                                  ORDER BY i.es_principal DESC, i.url)
                 FROM imagen_producto i
                 WHERE i.codigo_interno = p.codigo_interno), '[]'::jsonb),
       'admin_reportes'
FROM producto p
JOIN producto_ranking r USING (codigo_interno)
WHERE r.posicion = 3;

UPDATE actualizacion_stock a
SET id_producto_eliminado = pe.id
FROM producto_eliminado pe
WHERE a.codigo_interno = pe.codigo_interno;

UPDATE detalle_pedido d
SET id_producto_eliminado = pe.id
FROM producto_eliminado pe
WHERE d.codigo_interno = pe.codigo_interno;

DELETE FROM producto p
USING producto_eliminado pe
WHERE p.codigo_interno = pe.codigo_interno;

DROP TABLE producto_ranking;
