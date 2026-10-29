ALTER TABLE "categoria" ADD COLUMN "costo_importacion" numeric(12, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "categoria" ADD COLUMN "margen_ganancia" numeric(5, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "categoria" ADD COLUMN "activa" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "categoria" ADD CONSTRAINT "categoria_abreviatura_key" UNIQUE("abreviatura");--> statement-breakpoint
ALTER TABLE "categoria" ADD CONSTRAINT "rvw_categoria_costo_importacion" CHECK ("categoria"."costo_importacion" >= 0);--> statement-breakpoint
ALTER TABLE "categoria" ADD CONSTRAINT "rvw_categoria_margen_ganancia" CHECK ("categoria"."margen_ganancia" >= 0);--> statement-breakpoint
UPDATE "categoria" SET "nombre_categoria" = 'Sin categoría' WHERE "nombre_categoria" = 'Sin categoria' AND NOT EXISTS (SELECT 1 FROM "categoria" WHERE "nombre_categoria" = 'Sin categoría');--> statement-breakpoint
INSERT INTO "categoria" ("nombre_categoria", "abreviatura") VALUES ('Sin categoría', 'SNC') ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "categoria" SET "costo_importacion" = "porcentajes"."costo_importacion", "margen_ganancia" = "porcentajes"."margen_ganancia" FROM (SELECT "clasifica"."nombre_categoria", mode() WITHIN GROUP (ORDER BY coalesce("producto"."costo_importacion", 0) DESC) AS "costo_importacion", mode() WITHIN GROUP (ORDER BY "producto"."margen_ganancia" DESC) AS "margen_ganancia" FROM "clasifica" JOIN "producto" ON "producto"."codigo_interno" = "clasifica"."codigo_interno" GROUP BY "clasifica"."nombre_categoria") AS "porcentajes" WHERE "categoria"."nombre_categoria" = "porcentajes"."nombre_categoria";
