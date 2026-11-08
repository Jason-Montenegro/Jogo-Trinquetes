ALTER TABLE "detalle_pedido" DROP CONSTRAINT "fk_detalle_pedido_producto";
--> statement-breakpoint
ALTER TABLE "detalle_pedido" DROP CONSTRAINT "detalle_pedido_pkey";--> statement-breakpoint
ALTER TABLE "detalle_pedido" ALTER COLUMN "codigo_interno" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD COLUMN "id" integer PRIMARY KEY NOT NULL GENERATED ALWAYS AS IDENTITY (sequence name "detalle_pedido_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1);--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD COLUMN "id_producto_eliminado" integer;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "fk_detalle_pedido_producto_eliminado" FOREIGN KEY ("id_producto_eliminado") REFERENCES "public"."producto_eliminado"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "fk_detalle_pedido_producto" FOREIGN KEY ("codigo_interno") REFERENCES "public"."producto"("codigo_interno") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "detalle_pedido_producto_idx" ON "detalle_pedido" USING btree ("codigo_interno");--> statement-breakpoint
CREATE INDEX "detalle_pedido_producto_eliminado_idx" ON "detalle_pedido" USING btree ("id_producto_eliminado");--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "detalle_pedido_producto_unq" UNIQUE("numero_guia","codigo_interno");--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "detalle_pedido_producto_eliminado_unq" UNIQUE("numero_guia","id_producto_eliminado");--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "rvw_detalle_pedido_producto" CHECK (num_nonnulls("detalle_pedido"."codigo_interno", "detalle_pedido"."id_producto_eliminado") >= 1);--> statement-breakpoint
CREATE FUNCTION "rvw_detalle_pedido_producto_eliminado"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  -- above 1 when the change comes from a foreign key action (ON UPDATE CASCADE,
  -- ON DELETE SET NULL) instead of a statement run directly on this table
  "en_cascada" boolean := pg_trigger_depth() > 1;
BEGIN
  IF
    -- the product only follows a renamed or deleted product, and a line that left it never returns
    (NEW."codigo_interno" IS NOT DISTINCT FROM OLD."codigo_interno" OR ("en_cascada" AND OLD."codigo_interno" IS NOT NULL))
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
  RAISE EXCEPTION 'El producto de una línea de pedido solo cambia cuando el producto se renombra o se elimina'
    USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_detalle_pedido_producto_eliminado';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "rvw_detalle_pedido_producto_eliminado" BEFORE UPDATE OF "codigo_interno", "id_producto_eliminado" ON "detalle_pedido" FOR EACH ROW EXECUTE FUNCTION "rvw_detalle_pedido_producto_eliminado"();
