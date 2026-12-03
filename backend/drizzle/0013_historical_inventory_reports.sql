CREATE TABLE "producto_estado_inventario" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "producto_estado_inventario_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"codigo_interno" varchar(50) NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL,
	"nombre_producto" varchar(150) NOT NULL,
	"nombre_categoria" varchar(50),
	"cantidad_disponible" integer NOT NULL,
	"umbral_stock" integer NOT NULL,
	"costo_unitario" numeric(12, 2) NOT NULL,
	"eliminado" boolean DEFAULT false NOT NULL,
	CONSTRAINT "rvw_producto_estado_inventario_cantidad" CHECK ("producto_estado_inventario"."cantidad_disponible" >= 0),
	CONSTRAINT "rvw_producto_estado_inventario_umbral" CHECK ("producto_estado_inventario"."umbral_stock" >= 0),
	CONSTRAINT "rvw_producto_estado_inventario_costo" CHECK ("producto_estado_inventario"."costo_unitario" >= 0)
);
--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD COLUMN "margen_ganancia_venta" numeric(5, 2);--> statement-breakpoint
-- the backfill also touches lines of closed orders, which rvw_detalle_pedido_bloqueo
-- (migration 0011) rejects, so the trigger is off only while the new column is filled
ALTER TABLE "detalle_pedido" DISABLE TRIGGER "rvw_detalle_pedido_bloqueo";--> statement-breakpoint
UPDATE "detalle_pedido" AS d
SET "margen_ganancia_venta" = COALESCE(
  (SELECT p."margen_ganancia" FROM "producto" AS p WHERE p."codigo_interno" = d."codigo_interno"),
  (SELECT pe."margen_ganancia" FROM "producto_eliminado" AS pe WHERE pe."id" = d."id_producto_eliminado"),
  0
);--> statement-breakpoint
ALTER TABLE "detalle_pedido" ENABLE TRIGGER "rvw_detalle_pedido_bloqueo";--> statement-breakpoint
ALTER TABLE "detalle_pedido" ALTER COLUMN "margen_ganancia_venta" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "producto_estado_inventario_codigo_fecha_idx" ON "producto_estado_inventario" USING btree ("codigo_interno","fecha","id");--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "rvw_margen_ganancia_venta" CHECK ("detalle_pedido"."margen_ganancia_venta" >= 0);--> statement-breakpoint
INSERT INTO "producto_estado_inventario" (
  "codigo_interno", "fecha", "nombre_producto", "nombre_categoria",
  "cantidad_disponible", "umbral_stock", "costo_unitario", "eliminado"
)
SELECT
  p."codigo_interno", now(), p."nombre",
  (SELECT min(c."nombre_categoria") FROM "clasifica" AS c
   WHERE c."codigo_interno" = p."codigo_interno"),
  p."cantidad_disponible", p."umbral_stock",
  round(p."costo_item" * (1 + coalesce(p."costo_importacion", 0) / 100), 2),
  false
FROM "producto" AS p;--> statement-breakpoint
INSERT INTO "producto_estado_inventario" (
  "codigo_interno", "fecha", "nombre_producto", "nombre_categoria",
  "cantidad_disponible", "umbral_stock", "costo_unitario", "eliminado"
)
SELECT
  pe."codigo_interno",
  pe."fecha_eliminacion" AT TIME ZONE 'America/Costa_Rica',
  pe."nombre", pe."categorias" ->> 0, pe."cantidad_disponible",
  pe."umbral_stock",
  round(pe."costo_item" * (1 + coalesce(pe."costo_importacion", 0) / 100), 2),
  true
FROM "producto_eliminado" AS pe;--> statement-breakpoint
CREATE FUNCTION "registrar_estado_inventario_producto"() RETURNS trigger AS $$
DECLARE
  family_name varchar(50);
BEGIN
  IF TG_OP = 'DELETE' THEN
    SELECT min(c."nombre_categoria")
    INTO family_name
    FROM "clasifica" AS c
    WHERE c."codigo_interno" = OLD."codigo_interno";
    INSERT INTO "producto_estado_inventario" (
      "codigo_interno", "fecha", "nombre_producto", "nombre_categoria",
      "cantidad_disponible", "umbral_stock", "costo_unitario", "eliminado"
    )
    VALUES (
      OLD."codigo_interno", clock_timestamp(), OLD."nombre", family_name,
      OLD."cantidad_disponible", OLD."umbral_stock",
      round(OLD."costo_item" * (1 + coalesce(OLD."costo_importacion", 0) / 100), 2),
      true
    );
    RETURN OLD;
  END IF;
  SELECT min(c."nombre_categoria")
  INTO family_name
  FROM "clasifica" AS c
  WHERE c."codigo_interno" = NEW."codigo_interno";
  INSERT INTO "producto_estado_inventario" (
    "codigo_interno", "fecha", "nombre_producto", "nombre_categoria",
    "cantidad_disponible", "umbral_stock", "costo_unitario", "eliminado"
  )
  VALUES (
    NEW."codigo_interno", clock_timestamp(), NEW."nombre", family_name,
    NEW."cantidad_disponible", NEW."umbral_stock",
    round(NEW."costo_item" * (1 + coalesce(NEW."costo_importacion", 0) / 100), 2),
    false
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "producto_estado_inventario_after_change"
AFTER INSERT OR UPDATE ON "producto"
FOR EACH ROW EXECUTE FUNCTION "registrar_estado_inventario_producto"();--> statement-breakpoint
CREATE TRIGGER "producto_estado_inventario_before_delete"
BEFORE DELETE ON "producto"
FOR EACH ROW EXECUTE FUNCTION "registrar_estado_inventario_producto"();--> statement-breakpoint
CREATE FUNCTION "registrar_estado_inventario_familia"() RETURNS trigger AS $$
DECLARE
  product_row "producto"%ROWTYPE;
  family_name varchar(50);
BEGIN
  SELECT * INTO product_row
  FROM "producto"
  WHERE "codigo_interno" = NEW."codigo_interno";
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;
  SELECT min(c."nombre_categoria")
  INTO family_name
  FROM "clasifica" AS c
  WHERE c."codigo_interno" = NEW."codigo_interno";
  INSERT INTO "producto_estado_inventario" (
    "codigo_interno", "fecha", "nombre_producto", "nombre_categoria",
    "cantidad_disponible", "umbral_stock", "costo_unitario", "eliminado"
  )
  VALUES (
    product_row."codigo_interno", clock_timestamp(), product_row."nombre",
    family_name, product_row."cantidad_disponible",
    product_row."umbral_stock",
    round(product_row."costo_item" * (1 + coalesce(product_row."costo_importacion", 0) / 100), 2),
    false
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "producto_estado_inventario_family_change"
AFTER INSERT OR UPDATE ON "clasifica"
FOR EACH ROW EXECUTE FUNCTION "registrar_estado_inventario_familia"();--> statement-breakpoint
CREATE FUNCTION "registrar_margen_familia_venta"() RETURNS trigger AS $$
DECLARE
  profit_margin numeric(5, 2);
BEGIN
  IF NEW."margen_ganancia_venta" IS NULL THEN
    SELECT p."margen_ganancia"
    INTO profit_margin
    FROM "producto" AS p
    WHERE p."codigo_interno" = NEW."codigo_interno";
    IF profit_margin IS NULL THEN
      SELECT pe."margen_ganancia"
      INTO profit_margin
      FROM "producto_eliminado" AS pe
      WHERE pe."id" = NEW."id_producto_eliminado";
    END IF;
    NEW."margen_ganancia_venta" := coalesce(profit_margin, 0);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "detalle_pedido_margen_venta_insert"
BEFORE INSERT ON "detalle_pedido"
FOR EACH ROW EXECUTE FUNCTION "registrar_margen_familia_venta"();