ALTER TABLE "detalle_pedido" ADD COLUMN "costo_unitario" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD COLUMN "nombre_producto" varchar(150);--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD COLUMN "nombre_categoria" varchar(50);--> statement-breakpoint
-- existing lines take the cost, name and family the product has now, the closest
-- value left; the cost follows the same steps as calculateProductPrice
UPDATE "detalle_pedido" SET
  "costo_unitario" = "producto"."costo_item" + round("producto"."costo_item" * coalesce("producto"."costo_importacion", 0) / 100, 2),
  "nombre_producto" = "producto"."nombre",
  "nombre_categoria" = (SELECT min("clasifica"."nombre_categoria") FROM "clasifica" WHERE "clasifica"."codigo_interno" = "producto"."codigo_interno")
FROM "producto"
WHERE "producto"."codigo_interno" = "detalle_pedido"."codigo_interno";--> statement-breakpoint
-- lines of deleted products take them from the archive
UPDATE "detalle_pedido" SET
  "costo_unitario" = "producto_eliminado"."costo_item" + round("producto_eliminado"."costo_item" * coalesce("producto_eliminado"."costo_importacion", 0) / 100, 2),
  "nombre_producto" = "producto_eliminado"."nombre",
  "nombre_categoria" = "producto_eliminado"."categorias" ->> 0
FROM "producto_eliminado"
WHERE "detalle_pedido"."codigo_interno" IS NULL
  AND "producto_eliminado"."id" = "detalle_pedido"."id_producto_eliminado";--> statement-breakpoint
ALTER TABLE "detalle_pedido" ALTER COLUMN "costo_unitario" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ALTER COLUMN "nombre_producto" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "rvw_costo_unitario" CHECK ("detalle_pedido"."costo_unitario" >= 0);--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "rvw_detalle_pedido_nombre_producto" CHECK ("detalle_pedido"."nombre_producto" <> '');
