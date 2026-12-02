CREATE TABLE "cambio_pedido" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cambio_pedido_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"id_modificacion" integer NOT NULL,
	"tipo" varchar(10) NOT NULL,
	"codigo_interno" varchar(50),
	"nombre_producto" varchar(150),
	"precio_unitario" numeric(12, 2),
	"cantidad_anterior" integer,
	"cantidad_nueva" integer,
	"estado_anterior" varchar(20),
	"estado_nuevo" varchar(20),
	"fecha_entrega_anterior" date,
	"fecha_entrega_nueva" date,
	CONSTRAINT "rvw_cambio_pedido_producto" CHECK (("cambio_pedido"."tipo" = 'Producto') = (num_nonnulls("cambio_pedido"."codigo_interno", "cambio_pedido"."nombre_producto", "cambio_pedido"."precio_unitario", "cambio_pedido"."cantidad_anterior", "cambio_pedido"."cantidad_nueva") = 5)
        AND ("cambio_pedido"."tipo" = 'Producto' OR num_nonnulls("cambio_pedido"."codigo_interno", "cambio_pedido"."nombre_producto", "cambio_pedido"."precio_unitario", "cambio_pedido"."cantidad_anterior", "cambio_pedido"."cantidad_nueva") = 0)
        AND "cambio_pedido"."precio_unitario" >= 0
        AND "cambio_pedido"."cantidad_anterior" >= 0
        AND "cambio_pedido"."cantidad_nueva" >= 0
        AND "cambio_pedido"."cantidad_anterior" <> "cambio_pedido"."cantidad_nueva"),
	CONSTRAINT "rvw_cambio_pedido_estado" CHECK (("cambio_pedido"."tipo" = 'Estado') = (num_nonnulls("cambio_pedido"."estado_anterior", "cambio_pedido"."estado_nuevo") = 2)
        AND ("cambio_pedido"."tipo" = 'Estado' OR num_nonnulls("cambio_pedido"."estado_anterior", "cambio_pedido"."estado_nuevo") = 0)
        AND "cambio_pedido"."estado_anterior" <> "cambio_pedido"."estado_nuevo"),
	CONSTRAINT "rvw_cambio_pedido_entrega" CHECK (CASE WHEN "cambio_pedido"."tipo" = 'Entrega'
        THEN "cambio_pedido"."fecha_entrega_anterior" IS DISTINCT FROM "cambio_pedido"."fecha_entrega_nueva"
        ELSE num_nonnulls("cambio_pedido"."fecha_entrega_anterior", "cambio_pedido"."fecha_entrega_nueva") = 0 END)
);
--> statement-breakpoint
CREATE TABLE "modificacion_pedido" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "modificacion_pedido_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"numero_guia" varchar(50) NOT NULL,
	"registrado_por" varchar(30) NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "movimiento_credito" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "movimiento_credito_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nombre_usuario" varchar(30) NOT NULL,
	"monto" numeric(12, 2) NOT NULL,
	"saldo" numeric(12, 2) NOT NULL,
	"motivo" varchar(255) NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL,
	"numero_guia" varchar(50),
	"id_cambio" integer,
	"registrado_por" varchar(30),
	CONSTRAINT "movimiento_credito_cambio_unq" UNIQUE("id_cambio"),
	CONSTRAINT "rvw_movimiento_credito_monto" CHECK ("movimiento_credito"."monto" <> 0),
	CONSTRAINT "rvw_movimiento_credito_motivo" CHECK ("movimiento_credito"."motivo" <> ''),
	CONSTRAINT "rvw_movimiento_credito_cambio" CHECK ("movimiento_credito"."id_cambio" IS NULL OR num_nonnulls("movimiento_credito"."numero_guia", "movimiento_credito"."registrado_por") = 2)
);
--> statement-breakpoint
ALTER TABLE "cliente" ADD COLUMN "credito" numeric(12, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "cambio_pedido" ADD CONSTRAINT "fk_cambio_pedido_modificacion" FOREIGN KEY ("id_modificacion") REFERENCES "public"."modificacion_pedido"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "modificacion_pedido" ADD CONSTRAINT "fk_modificacion_pedido_pedido" FOREIGN KEY ("numero_guia") REFERENCES "public"."pedido"("numero_guia") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "modificacion_pedido" ADD CONSTRAINT "fk_modificacion_pedido_administrador" FOREIGN KEY ("registrado_por") REFERENCES "public"."administrador"("nombre_usuario") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "movimiento_credito" ADD CONSTRAINT "fk_movimiento_credito_cliente" FOREIGN KEY ("nombre_usuario") REFERENCES "public"."cliente"("nombre_usuario") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "movimiento_credito" ADD CONSTRAINT "fk_movimiento_credito_pedido" FOREIGN KEY ("numero_guia") REFERENCES "public"."pedido"("numero_guia") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "movimiento_credito" ADD CONSTRAINT "fk_movimiento_credito_cambio" FOREIGN KEY ("id_cambio") REFERENCES "public"."cambio_pedido"("id") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "movimiento_credito" ADD CONSTRAINT "fk_movimiento_credito_administrador" FOREIGN KEY ("registrado_por") REFERENCES "public"."administrador"("nombre_usuario") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "cambio_pedido_modificacion_idx" ON "cambio_pedido" USING btree ("id_modificacion");--> statement-breakpoint
CREATE INDEX "modificacion_pedido_pedido_idx" ON "modificacion_pedido" USING btree ("numero_guia","id");--> statement-breakpoint
CREATE INDEX "modificacion_pedido_fecha_idx" ON "modificacion_pedido" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "movimiento_credito_cliente_idx" ON "movimiento_credito" USING btree ("nombre_usuario","id");--> statement-breakpoint
CREATE INDEX "movimiento_credito_pedido_idx" ON "movimiento_credito" USING btree ("numero_guia");--> statement-breakpoint
-- a client starts without credit, and the balance only changes through movimiento_credito
CREATE FUNCTION "rvw_cliente_credito"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW."credito" <> 0 THEN
      RAISE EXCEPTION 'Un cliente nuevo empieza sin crédito; regístralo con un movimiento de crédito'
        USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_cliente_credito';
    END IF;
  -- depth 1 is an UPDATE run directly; rvw_movimiento_credito runs it one level deeper
  ELSIF NEW."credito" IS DISTINCT FROM OLD."credito" AND pg_trigger_depth() = 1 THEN
    RAISE EXCEPTION 'El crédito de un cliente solo cambia con un movimiento de crédito'
      USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_cliente_credito';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "rvw_cliente_credito" BEFORE INSERT OR UPDATE OF "credito" ON "cliente" FOR EACH ROW EXECUTE FUNCTION "rvw_cliente_credito"();--> statement-breakpoint
-- every movement adds its amount to the client's credit and records the balance after it;
-- the order must be the client's, and a movement caused by a change to an order must
-- match it: same order and administrator, and the value of the units that changed
CREATE FUNCTION "rvw_movimiento_credito"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."numero_guia" IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM "pedido"
    WHERE "pedido"."numero_guia" = NEW."numero_guia" AND "pedido"."nombre_usuario" = NEW."nombre_usuario"
  ) THEN
    RAISE EXCEPTION 'El pedido % no es del cliente %', NEW."numero_guia", NEW."nombre_usuario"
      USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_movimiento_credito_pedido';
  END IF;
  IF NEW."id_cambio" IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM "cambio_pedido"
    JOIN "modificacion_pedido" ON "modificacion_pedido"."id" = "cambio_pedido"."id_modificacion"
    WHERE "cambio_pedido"."id" = NEW."id_cambio"
      AND "cambio_pedido"."tipo" = 'Producto'
      AND "modificacion_pedido"."numero_guia" = NEW."numero_guia"
      AND "modificacion_pedido"."registrado_por" = NEW."registrado_por"
      AND ("cambio_pedido"."cantidad_anterior" - "cambio_pedido"."cantidad_nueva") * "cambio_pedido"."precio_unitario" = NEW."monto"
  ) THEN
    RAISE EXCEPTION 'El movimiento no corresponde al cambio %', NEW."id_cambio"
      USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_movimiento_credito_cambio_pedido';
  END IF;
  -- the row lock on the client orders concurrent movements, so each balance follows the last one
  UPDATE "cliente" SET "credito" = "credito" + NEW."monto"
  WHERE "cliente"."nombre_usuario" = NEW."nombre_usuario"
  RETURNING "credito" INTO NEW."saldo";
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El cliente % no existe', NEW."nombre_usuario"
      USING ERRCODE = 'foreign_key_violation', CONSTRAINT = 'fk_movimiento_credito_cliente';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "rvw_movimiento_credito" BEFORE INSERT ON "movimiento_credito" FOR EACH ROW EXECUTE FUNCTION "rvw_movimiento_credito"();--> statement-breakpoint
-- the order log and the credit account are read only: rows are only added. The one
-- change allowed is a foreign key cascade renaming a parent row (an order, a client or
-- an administrator); the trigger arguments list the columns that may follow it
CREATE FUNCTION "rvw_solo_lectura"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE'
    AND pg_trigger_depth() > 1
    AND (to_jsonb(NEW) - TG_ARGV) = (to_jsonb(OLD) - TG_ARGV)
  THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'La tabla % es de solo lectura', TG_TABLE_NAME
    USING ERRCODE = 'check_violation', CONSTRAINT = 'rvw_' || TG_TABLE_NAME || '_solo_lectura';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "rvw_modificacion_pedido_solo_lectura" BEFORE UPDATE OR DELETE ON "modificacion_pedido" FOR EACH ROW EXECUTE FUNCTION "rvw_solo_lectura"('numero_guia', 'registrado_por');--> statement-breakpoint
CREATE TRIGGER "rvw_cambio_pedido_solo_lectura" BEFORE UPDATE OR DELETE ON "cambio_pedido" FOR EACH ROW EXECUTE FUNCTION "rvw_solo_lectura"();--> statement-breakpoint
CREATE TRIGGER "rvw_movimiento_credito_solo_lectura" BEFORE UPDATE OR DELETE ON "movimiento_credito" FOR EACH ROW EXECUTE FUNCTION "rvw_solo_lectura"('nombre_usuario', 'numero_guia', 'registrado_por');--> statement-breakpoint
-- saldo_ajuste kept one balance per order, positive when the client owed the store;
-- those balances move to the client's credit account with the opposite sign
INSERT INTO "movimiento_credito" ("nombre_usuario", "monto", "motivo", "numero_guia")
SELECT "nombre_usuario", -"saldo_ajuste", 'Ajuste del pedido registrado antes de la cuenta de crédito', "numero_guia"
FROM "pedido"
WHERE "saldo_ajuste" <> 0
ORDER BY "fecha_solicitud", "numero_guia";--> statement-breakpoint
ALTER TABLE "pedido" DROP COLUMN "saldo_ajuste";
