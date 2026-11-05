DELETE FROM "categoria" WHERE "nombre_categoria" IN ('Sin categoria', 'Sin categoría') AND NOT EXISTS (SELECT 1 FROM "clasifica" WHERE "clasifica"."nombre_categoria" = "categoria"."nombre_categoria");--> statement-breakpoint
DO $$
DECLARE
  "sin_categoria" text;
BEGIN
  SELECT string_agg("producto"."codigo_interno", ', ') INTO "sin_categoria" FROM "producto" WHERE NOT EXISTS (SELECT 1 FROM "clasifica" WHERE "clasifica"."codigo_interno" = "producto"."codigo_interno");
  IF "sin_categoria" IS NOT NULL THEN
    RAISE EXCEPTION 'Productos sin categoría: %', "sin_categoria" USING HINT = 'Asigna una categoría a cada producto en "clasifica" y vuelve a migrar.';
  END IF;
END;
$$;--> statement-breakpoint
CREATE FUNCTION "rvw_producto_categoria"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  "codigo" varchar(50);
BEGIN
  IF TG_OP = 'INSERT' THEN
    "codigo" := NEW."codigo_interno";
  ELSE
    "codigo" := OLD."codigo_interno";
  END IF;
  IF EXISTS (SELECT 1 FROM "producto" WHERE "producto"."codigo_interno" = "codigo") AND NOT EXISTS (SELECT 1 FROM "clasifica" WHERE "clasifica"."codigo_interno" = "codigo") THEN
    RAISE EXCEPTION 'El producto % no tiene categoría', "codigo" USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_producto_categoria';
  END IF;
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "rvw_producto_categoria" AFTER INSERT ON "producto" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "rvw_producto_categoria"();--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "rvw_clasifica_categoria" AFTER UPDATE OR DELETE ON "clasifica" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "rvw_producto_categoria"();
