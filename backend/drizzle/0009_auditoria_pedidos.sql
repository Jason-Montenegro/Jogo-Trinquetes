DO $$
BEGIN
  CREATE TABLE "auditoria" (
    "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "auditoria_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
    "actor" text,
    "accion" text NOT NULL,
    "referencia" text,
    "datos" jsonb,
    "fecha" timestamp with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "detalle_pedido" ADD COLUMN "unidades_reservadas" integer;
  ALTER TABLE "pedido" ADD COLUMN "saldo_ajuste" numeric(18, 2) DEFAULT '0' NOT NULL;
  CREATE INDEX "auditoria_referencia_idx" ON "auditoria" USING btree ("referencia","id");
END;
$$;
