CREATE TABLE "producto_eliminado" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "producto_eliminado_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"codigo_interno" varchar(50) NOT NULL,
	"codigo_externo" varchar(50),
	"nombre" varchar(150) NOT NULL,
	"descripcion" text NOT NULL,
	"costo_importacion" numeric(12, 2),
	"costo_item" numeric(12, 2) NOT NULL,
	"margen_ganancia" numeric(5, 2) NOT NULL,
	"cantidad_disponible" integer NOT NULL,
	"umbral_stock" integer NOT NULL,
	"permite_contra_pedido" boolean NOT NULL,
	"activo" boolean NOT NULL,
	"fecha_creacion" timestamp NOT NULL,
	"categorias" jsonb NOT NULL,
	"imagenes" jsonb NOT NULL,
	"fecha_eliminacion" timestamp DEFAULT now() NOT NULL,
	"eliminado_por" varchar(30) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "categoria" ADD COLUMN "activo" boolean DEFAULT true NOT NULL;