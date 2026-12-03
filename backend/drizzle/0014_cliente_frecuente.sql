ALTER TABLE "detalle_pedido" ADD COLUMN "descuento_unitario" numeric(12, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "pedido" ADD COLUMN "porcentaje_descuento" numeric(5, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "rvw_descuento_unitario" CHECK ("detalle_pedido"."descuento_unitario" >= 0);--> statement-breakpoint
ALTER TABLE "pedido" ADD CONSTRAINT "rvw_pedido_porcentaje_descuento" CHECK ("pedido"."porcentaje_descuento" BETWEEN 0 AND 100);--> statement-breakpoint
-- a client becomes "frecuente" once it has 4 orders that were not cancelled
-- (CheckoutRepository.createOrder); clients who already reached it are moved now
INSERT INTO "categoria_cliente" VALUES ('regular'), ('frecuente') ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "cliente" SET "nombre_categoria_cliente" = 'frecuente'
WHERE "nombre_categoria_cliente" = 'regular'
  AND (
    SELECT count(*) FROM "pedido"
    WHERE "pedido"."nombre_usuario" = "cliente"."nombre_usuario"
      AND "pedido"."estado" <> 'Cancelado'
  ) >= 4;
