CREATE TABLE "actualizacion_stock" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "actualizacion_stock_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"codigo_interno" varchar(50),
	"id_producto_eliminado" integer,
	"operacion" varchar(10) NOT NULL,
	"cantidad" integer NOT NULL,
	"fecha_actualizacion" date NOT NULL,
	"fecha_registro" timestamp DEFAULT now() NOT NULL,
	"registrado_por" varchar(30) NOT NULL,
	CONSTRAINT "rvw_actualizacion_stock_operacion" CHECK ("actualizacion_stock"."operacion" IN ('Entrada', 'Salida')),
	CONSTRAINT "rvw_actualizacion_stock_cantidad" CHECK ("actualizacion_stock"."cantidad" > 0),
	CONSTRAINT "rvw_actualizacion_stock_producto" CHECK (num_nonnulls("actualizacion_stock"."codigo_interno", "actualizacion_stock"."id_producto_eliminado") >= 1)
);
--> statement-breakpoint
ALTER TABLE "actualizacion_stock" ADD CONSTRAINT "fk_actualizacion_stock_producto" FOREIGN KEY ("codigo_interno") REFERENCES "public"."producto"("codigo_interno") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "actualizacion_stock" ADD CONSTRAINT "fk_actualizacion_stock_producto_eliminado" FOREIGN KEY ("id_producto_eliminado") REFERENCES "public"."producto_eliminado"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "actualizacion_stock" ADD CONSTRAINT "fk_actualizacion_stock_administrador" FOREIGN KEY ("registrado_por") REFERENCES "public"."administrador"("nombre_usuario") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "actualizacion_stock_producto_idx" ON "actualizacion_stock" USING btree ("codigo_interno","fecha_actualizacion");--> statement-breakpoint
CREATE INDEX "actualizacion_stock_producto_eliminado_idx" ON "actualizacion_stock" USING btree ("id_producto_eliminado");--> statement-breakpoint
CREATE FUNCTION "rvw_actualizacion_stock_inmutable"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  -- above 1 when the change comes from a foreign key action (ON UPDATE CASCADE,
  -- ON DELETE SET NULL) instead of a statement run directly on this table
  "en_cascada" boolean := pg_trigger_depth() > 1;
BEGIN
  IF TG_OP = 'UPDATE'
    AND (NEW."id", NEW."operacion", NEW."cantidad", NEW."fecha_actualizacion", NEW."fecha_registro")
      IS NOT DISTINCT FROM (OLD."id", OLD."operacion", OLD."cantidad", OLD."fecha_actualizacion", OLD."fecha_registro")
    -- who registered it only follows a renamed admin
    AND (NEW."registrado_por" = OLD."registrado_por" OR "en_cascada")
    -- the product only follows a renamed or deleted product, and a row that left it never returns
    AND (NEW."codigo_interno" IS NOT DISTINCT FROM OLD."codigo_interno" OR ("en_cascada" AND OLD."codigo_interno" IS NOT NULL))
    -- the archive is set once, to the archive of that same product
    AND (
      NEW."id_producto_eliminado" IS NOT DISTINCT FROM OLD."id_producto_eliminado"
      OR (
        OLD."id_producto_eliminado" IS NULL
        AND OLD."codigo_interno" IS NOT NULL
        AND (SELECT "codigo_interno" FROM "producto_eliminado" WHERE "id" = NEW."id_producto_eliminado") = OLD."codigo_interno"
      )
    )
  THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Las actualizaciones de stock no se modifican ni se eliminan; registra una operación contraria'
    USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_actualizacion_stock_inmutable';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "rvw_actualizacion_stock_inmutable" BEFORE UPDATE OR DELETE ON "actualizacion_stock" FOR EACH ROW EXECUTE FUNCTION "rvw_actualizacion_stock_inmutable"();
