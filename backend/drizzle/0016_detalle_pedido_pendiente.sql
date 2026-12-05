ALTER TABLE "detalle_pedido" DROP CONSTRAINT "detalle_pedido_producto_unq";--> statement-breakpoint
ALTER TABLE "detalle_pedido" DROP CONSTRAINT "detalle_pedido_producto_eliminado_unq";--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "detalle_pedido_producto_unq" UNIQUE("numero_guia","codigo_interno","precio_unitario","descuento_unitario","costo_unitario","margen_ganancia_venta","nombre_producto","nombre_categoria");--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "detalle_pedido_producto_eliminado_unq" UNIQUE("numero_guia","id_producto_eliminado","precio_unitario","descuento_unitario","costo_unitario","margen_ganancia_venta","nombre_producto","nombre_categoria");--> statement-breakpoint
-- The sale values of a line are priced here exactly as the backend prices them
-- (calculateProductPrice and applyDiscount): in double precision, every step rounded
-- to cents the way Math.round does, so a line repriced here and one written at
-- checkout always agree to the cent. IVA is TAX_RATE in models/Product.ts.
CREATE FUNCTION "rvw_redondear"("valor" float8) RETURNS float8 LANGUAGE sql IMMUTABLE AS $$
  -- Math.round: the nearest integer, halves up
  SELECT CASE WHEN "valor" - floor("valor") >= 0.5 THEN floor("valor") + 1 ELSE floor("valor") END
$$;--> statement-breakpoint
CREATE FUNCTION "rvw_centavos"("valor" float8) RETURNS float8 LANGUAGE sql IMMUTABLE AS $$
  -- roundCents in models/Product.ts
  SELECT "rvw_redondear"(("valor" + 2.220446049250313e-16::float8) * 100) / 100
$$;--> statement-breakpoint
CREATE FUNCTION "rvw_precio_venta"(
  "costo_item" numeric, "costo_importacion" numeric, "margen_ganancia" numeric, "porcentaje_descuento" numeric,
  OUT "precio_unitario" numeric, OUT "descuento_unitario" numeric, OUT "costo_unitario" numeric
) LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  "item" float8 := "costo_item";
  "costo" float8;
  "sin_iva" float8;
  "centavos" float8;
  "descuento" float8;
BEGIN
  "costo" := "rvw_centavos"("item" + "rvw_centavos"("item" * coalesce("costo_importacion", 0)::float8 / 100));
  "sin_iva" := "rvw_centavos"("costo" + "rvw_centavos"("costo" * "margen_ganancia"::float8 / 100));
  "centavos" := "rvw_redondear"("rvw_centavos"("sin_iva" + "rvw_centavos"("sin_iva" * 13 / 100)) * 100);
  "descuento" := "rvw_redondear"("centavos" * "porcentaje_descuento"::float8 / 100);
  "precio_unitario" := ("centavos" - "descuento")::numeric / 100;
  "descuento_unitario" := "descuento"::numeric / 100;
  "costo_unitario" := "rvw_redondear"("costo" * 100)::numeric / 100;
END;
$$;--> statement-breakpoint
-- A pending order follows its products: every line of a live product in a Pendiente
-- order takes the product's current price, cost, margin, name and family, and lines
-- split while the order was in process (see AdminOrderItems) merge back into one.
-- The difference in what the client pays moves their credit. Limited to one product
-- (codigo) and/or one order (guia) when given; actor is the administrator recorded
-- on the credit movements, when there is one. Returns the lines that changed.
CREATE FUNCTION "rvw_detalle_pedido_pendiente"("codigo" varchar, "guia" varchar, "actor" varchar) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
  "grupo" record;
  "monto" numeric;
  "cambiadas" integer := 0;
BEGIN
  -- the orders stay Pendiente until this transaction ends, and an administrator
  -- editing one of them finishes first
  PERFORM 1 FROM "pedido"
  WHERE "pedido"."estado" = 'Pendiente'
    AND ("guia" IS NULL OR "pedido"."numero_guia" = "guia")
    AND EXISTS (
      SELECT 1 FROM "detalle_pedido"
      WHERE "detalle_pedido"."numero_guia" = "pedido"."numero_guia"
        AND "detalle_pedido"."codigo_interno" IS NOT NULL
        AND ("codigo" IS NULL OR "detalle_pedido"."codigo_interno" = "codigo")
    )
  ORDER BY "pedido"."numero_guia"
  FOR SHARE;

  FOR "grupo" IN
    SELECT "lineas".*, "venta"."precio_unitario", "venta"."descuento_unitario", "venta"."costo_unitario",
      "producto"."margen_ganancia", "producto"."nombre", "familia"."nombre_categoria"
    FROM (
      SELECT "detalle_pedido"."numero_guia", "detalle_pedido"."codigo_interno",
        "pedido"."nombre_usuario", "pedido"."porcentaje_descuento",
        min("detalle_pedido"."id") AS "id",
        count(*) AS "lineas",
        sum("detalle_pedido"."cantidad")::integer AS "cantidad",
        sum("detalle_pedido"."unidades_reservadas")::integer AS "reservadas",
        bool_or("detalle_pedido"."unidades_reservadas" IS NULL) AS "reserva_desconocida",
        bool_or("detalle_pedido"."contra_pedido") AS "contra_pedido",
        sum("detalle_pedido"."cantidad" * "detalle_pedido"."precio_unitario") AS "monto_anterior",
        -- the values of the line when there is only one
        min("detalle_pedido"."precio_unitario") AS "precio_anterior",
        min("detalle_pedido"."descuento_unitario") AS "descuento_anterior",
        min("detalle_pedido"."costo_unitario") AS "costo_anterior",
        min("detalle_pedido"."margen_ganancia_venta") AS "margen_anterior",
        min("detalle_pedido"."nombre_producto") AS "nombre_anterior",
        min("detalle_pedido"."nombre_categoria") AS "familia_anterior"
      FROM "detalle_pedido"
      JOIN "pedido" ON "pedido"."numero_guia" = "detalle_pedido"."numero_guia"
      WHERE "pedido"."estado" = 'Pendiente'
        AND "detalle_pedido"."codigo_interno" IS NOT NULL
        AND ("codigo" IS NULL OR "detalle_pedido"."codigo_interno" = "codigo")
        AND ("guia" IS NULL OR "detalle_pedido"."numero_guia" = "guia")
      GROUP BY "detalle_pedido"."numero_guia", "detalle_pedido"."codigo_interno", "pedido"."numero_guia"
    ) AS "lineas"
    JOIN "producto" ON "producto"."codigo_interno" = "lineas"."codigo_interno"
    CROSS JOIN LATERAL "rvw_precio_venta"("producto"."costo_item", "producto"."costo_importacion",
      "producto"."margen_ganancia", "lineas"."porcentaje_descuento") AS "venta"
    -- a product without a family keeps the one its line has
    CROSS JOIN LATERAL (
      SELECT coalesce(min("clasifica"."nombre_categoria"), "lineas"."familia_anterior") AS "nombre_categoria"
      FROM "clasifica" WHERE "clasifica"."codigo_interno" = "producto"."codigo_interno"
    ) AS "familia"
    WHERE "lineas"."lineas" > 1
      OR ("lineas"."precio_anterior", "lineas"."descuento_anterior", "lineas"."costo_anterior",
          "lineas"."margen_anterior", "lineas"."nombre_anterior", "lineas"."familia_anterior")
        IS DISTINCT FROM ("venta"."precio_unitario", "venta"."descuento_unitario", "venta"."costo_unitario",
          "producto"."margen_ganancia", "producto"."nombre", "familia"."nombre_categoria")
    ORDER BY "lineas"."numero_guia", "lineas"."codigo_interno"
  LOOP
    -- the other lines go first, so the one kept can take their values
    DELETE FROM "detalle_pedido"
    WHERE "detalle_pedido"."numero_guia" = "grupo"."numero_guia"
      AND "detalle_pedido"."codigo_interno" = "grupo"."codigo_interno"
      AND "detalle_pedido"."id" <> "grupo"."id";
    UPDATE "detalle_pedido" SET
      "cantidad" = "grupo"."cantidad",
      "unidades_reservadas" = CASE WHEN "grupo"."reserva_desconocida" THEN NULL ELSE "grupo"."reservadas" END,
      "contra_pedido" = CASE WHEN "grupo"."reserva_desconocida" THEN "grupo"."contra_pedido"
        ELSE "grupo"."reservadas" < "grupo"."cantidad" END,
      "precio_unitario" = "grupo"."precio_unitario",
      "descuento_unitario" = "grupo"."descuento_unitario",
      "costo_unitario" = "grupo"."costo_unitario",
      "margen_ganancia_venta" = "grupo"."margen_ganancia",
      "nombre_producto" = "grupo"."nombre",
      "nombre_categoria" = "grupo"."nombre_categoria"
    WHERE "detalle_pedido"."id" = "grupo"."id";

    -- positive when the price went down: the store owes the client the difference
    "monto" := "grupo"."monto_anterior" - "grupo"."cantidad" * "grupo"."precio_unitario";
    IF "monto" <> 0 THEN
      INSERT INTO "movimiento_credito" ("nombre_usuario", "monto", "saldo", "motivo", "numero_guia", "registrado_por")
      VALUES ("grupo"."nombre_usuario", "monto", 0,
        "grupo"."nombre" || ': precio actualizado (×' || "grupo"."cantidad" || ')',
        "grupo"."numero_guia", "actor");
    END IF;
    "cambiadas" := "cambiadas" + "grupo"."lineas";
  END LOOP;
  RETURN "cambiadas";
END;
$$;--> statement-breakpoint
-- Deferred to the end of the transaction, so a product edited in several statements
-- (its fields, then its family) reprices its pending orders once, with its final values
CREATE FUNCTION "rvw_pedidos_pendientes"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'pedido' THEN
    PERFORM "rvw_detalle_pedido_pendiente"(NULL, NEW."numero_guia", NULL);
  ELSE
    PERFORM "rvw_detalle_pedido_pendiente"(NEW."codigo_interno", NULL, NULL);
  END IF;
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "rvw_producto_pedidos_pendientes" AFTER UPDATE OF "nombre", "costo_item", "costo_importacion", "margen_ganancia" ON "producto"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  WHEN (OLD."nombre" IS DISTINCT FROM NEW."nombre"
    OR OLD."costo_item" IS DISTINCT FROM NEW."costo_item"
    OR OLD."costo_importacion" IS DISTINCT FROM NEW."costo_importacion"
    OR OLD."margen_ganancia" IS DISTINCT FROM NEW."margen_ganancia")
  EXECUTE FUNCTION "rvw_pedidos_pendientes"();--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "rvw_clasifica_pedidos_pendientes" AFTER INSERT OR UPDATE ON "clasifica"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  EXECUTE FUNCTION "rvw_pedidos_pendientes"();--> statement-breakpoint
-- an order back in Pendiente catches up with its products
CREATE CONSTRAINT TRIGGER "rvw_pedido_pendiente" AFTER UPDATE OF "estado" ON "pedido"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  WHEN (NEW."estado" = 'Pendiente' AND OLD."estado" <> 'Pendiente')
  EXECUTE FUNCTION "rvw_pedidos_pendientes"();--> statement-breakpoint
-- pending orders placed before this migration catch up with their products now
SELECT "rvw_detalle_pedido_pendiente"(NULL, NULL, NULL);
