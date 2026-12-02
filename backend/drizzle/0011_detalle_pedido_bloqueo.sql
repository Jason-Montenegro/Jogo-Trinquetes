-- what can change in an order line depends on the state of its order:
--   Pendiente: everything
--   En proceso, Enviado: everything except the sale values (price, cost, name, family)
--   Entregado, Cancelado: nothing, and the line cannot be deleted; only the product
--     link may still change, when the product is renamed or permanently deleted,
--     which rvw_detalle_pedido_producto_eliminado (migration 0008) already restricts
CREATE FUNCTION "rvw_detalle_pedido_bloqueo"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  "estado" varchar;
BEGIN
  SELECT "pedido"."estado" INTO "estado" FROM "pedido" WHERE "pedido"."numero_guia" = OLD."numero_guia";

  IF "estado" IN ('Entregado', 'Cancelado') THEN
    IF TG_OP = 'DELETE'
      -- every column of the line, now and in the future, except the product link
      OR (to_jsonb(NEW) - 'codigo_interno' - 'id_producto_eliminado') IS DISTINCT FROM (to_jsonb(OLD) - 'codigo_interno' - 'id_producto_eliminado')
    THEN
      RAISE EXCEPTION 'Las líneas de un pedido % no cambian', lower("estado")
        USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_detalle_pedido_cerrado';
    END IF;
  ELSIF "estado" IN ('En proceso', 'Enviado') AND TG_OP = 'UPDATE' THEN
    IF NEW."precio_unitario" IS DISTINCT FROM OLD."precio_unitario"
      OR NEW."costo_unitario" IS DISTINCT FROM OLD."costo_unitario"
      OR NEW."nombre_producto" IS DISTINCT FROM OLD."nombre_producto"
      OR NEW."nombre_categoria" IS DISTINCT FROM OLD."nombre_categoria"
    THEN
      RAISE EXCEPTION 'El precio, costo, nombre y familia de una línea no cambian una vez que el pedido está %', lower("estado")
        USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_detalle_pedido_venta';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "rvw_detalle_pedido_bloqueo" BEFORE UPDATE OR DELETE ON "detalle_pedido" FOR EACH ROW EXECUTE FUNCTION "rvw_detalle_pedido_bloqueo"();
