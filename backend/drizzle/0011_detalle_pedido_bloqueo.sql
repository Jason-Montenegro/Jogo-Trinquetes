-- what can change in the lines of an order depends on the state of the order:
--   Pendiente: everything; lines can be added and removed
--   En proceso: lines can be added and removed, and their quantities change, but
--     an existing line keeps its sale values (price, cost, name, family)
--   Enviado, Entregado, Cancelado: nothing; lines cannot be added, changed or removed
-- Only the links of a line follow their parent rows in every state: the product
-- when it is renamed or permanently deleted (rvw_detalle_pedido_producto_eliminado,
-- migration 0008, restricts how) and the order when its tracking number changes.
CREATE FUNCTION "rvw_detalle_pedido_bloqueo"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  "enlaces" text[] := ARRAY['codigo_interno', 'id_producto_eliminado', 'numero_guia'];
  "estado_anterior" varchar;
  "estado_nuevo" varchar;
  "cerrado" varchar;
BEGIN
  -- only the links change: always allowed, and checked without reading the order so
  -- cascades over many lines stay cheap; the order link only follows a cascade
  IF TG_OP = 'UPDATE'
    AND (to_jsonb(NEW) - "enlaces") = (to_jsonb(OLD) - "enlaces")
    AND (NEW."numero_guia" = OLD."numero_guia" OR pg_trigger_depth() > 1)
  THEN
    RETURN NEW;
  END IF;

  -- the share lock keeps the order from changing state until this transaction ends
  IF TG_OP <> 'INSERT' THEN
    SELECT "pedido"."estado" INTO "estado_anterior" FROM "pedido" WHERE "pedido"."numero_guia" = OLD."numero_guia" FOR SHARE;
  END IF;
  IF TG_OP = 'INSERT' THEN
    SELECT "pedido"."estado" INTO "estado_nuevo" FROM "pedido" WHERE "pedido"."numero_guia" = NEW."numero_guia" FOR SHARE;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW."numero_guia" <> OLD."numero_guia" THEN
      SELECT "pedido"."estado" INTO "estado_nuevo" FROM "pedido" WHERE "pedido"."numero_guia" = NEW."numero_guia" FOR SHARE;
    END IF;
  END IF;

  IF "estado_anterior" IN ('Enviado', 'Entregado', 'Cancelado') THEN
    "cerrado" := "estado_anterior";
  ELSIF "estado_nuevo" IN ('Enviado', 'Entregado', 'Cancelado') THEN
    "cerrado" := "estado_nuevo";
  END IF;
  IF "cerrado" IS NOT NULL THEN
    RAISE EXCEPTION 'Las líneas de un pedido % no cambian', lower("cerrado")
      USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_detalle_pedido_cerrado';
  END IF;

  IF TG_OP = 'UPDATE' AND "estado_anterior" = 'En proceso' AND (
    NEW."precio_unitario" IS DISTINCT FROM OLD."precio_unitario"
    OR NEW."costo_unitario" IS DISTINCT FROM OLD."costo_unitario"
    OR NEW."nombre_producto" IS DISTINCT FROM OLD."nombre_producto"
    OR NEW."nombre_categoria" IS DISTINCT FROM OLD."nombre_categoria"
  ) THEN
    RAISE EXCEPTION 'El precio, costo, nombre y familia de una línea no cambian una vez que el pedido está en proceso'
      USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_detalle_pedido_venta';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "rvw_detalle_pedido_bloqueo" BEFORE INSERT OR UPDATE OR DELETE ON "detalle_pedido" FOR EACH ROW EXECUTE FUNCTION "rvw_detalle_pedido_bloqueo"();
