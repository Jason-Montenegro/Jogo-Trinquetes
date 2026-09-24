CREATE TABLE "administrador" (
	"nombre_usuario" varchar(30) PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "aplica_a" (
	"id_promocion" integer NOT NULL,
	"codigo_interno" varchar(50) NOT NULL,
	CONSTRAINT "aplica_a_pkey" PRIMARY KEY("id_promocion","codigo_interno")
);
--> statement-breakpoint
CREATE TABLE "canton" (
	"nombre_canton" varchar(30) PRIMARY KEY NOT NULL,
	"nombre_provincia" varchar(15) NOT NULL,
	CONSTRAINT "rvw_canton_nombre" CHECK ("canton"."nombre_canton" <> '')
);
--> statement-breakpoint
CREATE TABLE "carrito" (
	"nombre_usuario" varchar(30) PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categoria" (
	"nombre_categoria" varchar(50) PRIMARY KEY NOT NULL,
	CONSTRAINT "rvw_categoria_nombre" CHECK ("categoria"."nombre_categoria" <> '')
);
--> statement-breakpoint
CREATE TABLE "categoria_cliente" (
	"nombre_categoria_cliente" varchar(20) PRIMARY KEY NOT NULL,
	CONSTRAINT "rvw_categoria_cliente_nombre" CHECK ("categoria_cliente"."nombre_categoria_cliente" <> '')
);
--> statement-breakpoint
CREATE TABLE "clasifica" (
	"codigo_interno" varchar(50) NOT NULL,
	"nombre_categoria" varchar(50) NOT NULL,
	"nombre_subcategoria" varchar(50) NOT NULL,
	CONSTRAINT "clasifica_pkey" PRIMARY KEY("codigo_interno","nombre_categoria","nombre_subcategoria")
);
--> statement-breakpoint
CREATE TABLE "cliente" (
	"nombre_usuario" varchar(30) PRIMARY KEY NOT NULL,
	"identificacion" varchar(30) NOT NULL,
	"nombre_completo" varchar(150) NOT NULL,
	"telefono" varchar(20),
	"nombre_categoria_cliente" varchar(20) NOT NULL,
	CONSTRAINT "cliente_identificacion_key" UNIQUE("identificacion"),
	CONSTRAINT "rvw_cliente_identificacion" CHECK ("cliente"."identificacion" <> ''),
	CONSTRAINT "rvw_cliente_nombre" CHECK ("cliente"."nombre_completo" <> ''),
	CONSTRAINT "rvw_cliente_telefono" CHECK ("cliente"."telefono" IS NULL OR "cliente"."telefono" <> '')
);
--> statement-breakpoint
CREATE TABLE "condicion_promocion" (
	"id_promocion" integer NOT NULL,
	"condicion" varchar(255) NOT NULL,
	CONSTRAINT "condicion_promocion_pkey" PRIMARY KEY("id_promocion","condicion"),
	CONSTRAINT "rvw_condicion" CHECK ("condicion_promocion"."condicion" <> '')
);
--> statement-breakpoint
CREATE TABLE "detalle_carrito" (
	"nombre_usuario" varchar(30) NOT NULL,
	"codigo_interno" varchar(50) NOT NULL,
	"cantidad" integer NOT NULL,
	CONSTRAINT "detalle_carrito_pkey" PRIMARY KEY("nombre_usuario","codigo_interno"),
	CONSTRAINT "detalle_carrito_cantidad_check" CHECK ("detalle_carrito"."cantidad" > 0)
);
--> statement-breakpoint
CREATE TABLE "detalle_pedido" (
	"numero_guia" varchar(50) NOT NULL,
	"codigo_interno" varchar(50) NOT NULL,
	"cantidad" integer NOT NULL,
	"precio_unitario" numeric(12, 2) NOT NULL,
	"contra_pedido" boolean DEFAULT false NOT NULL,
	CONSTRAINT "detalle_pedido_pkey" PRIMARY KEY("numero_guia","codigo_interno"),
	CONSTRAINT "detalle_pedido_cantidad_check" CHECK ("detalle_pedido"."cantidad" > 0),
	CONSTRAINT "rvw_precio_unitario" CHECK ("detalle_pedido"."precio_unitario" >= 0)
);
--> statement-breakpoint
CREATE TABLE "distrito" (
	"nombre_canton" varchar(30) NOT NULL,
	"nombre_distrito" varchar(40) NOT NULL,
	CONSTRAINT "distrito_pkey" PRIMARY KEY("nombre_canton","nombre_distrito"),
	CONSTRAINT "rvw_distrito_nombre" CHECK ("distrito"."nombre_distrito" <> '')
);
--> statement-breakpoint
CREATE TABLE "imagen_producto" (
	"codigo_interno" varchar(50) NOT NULL,
	"imagen" varchar(500) NOT NULL,
	CONSTRAINT "imagen_producto_pkey" PRIMARY KEY("codigo_interno","imagen"),
	CONSTRAINT "rvw_imagen" CHECK ("imagen_producto"."imagen" <> '')
);
--> statement-breakpoint
CREATE TABLE "pedido" (
	"numero_guia" varchar(50) PRIMARY KEY NOT NULL,
	"nombre_usuario" varchar(30) NOT NULL,
	"fecha_solicitud" date DEFAULT CURRENT_DATE NOT NULL,
	"fecha_entrega" date,
	"estado" varchar(15) DEFAULT 'Pendiente' NOT NULL,
	"metodo_pago" varchar(15) NOT NULL,
	"nombre_canton" varchar(30) NOT NULL,
	"nombre_distrito" varchar(40) NOT NULL,
	"senias" varchar(255) NOT NULL,
	CONSTRAINT "rvw_pedido_guia" CHECK ("pedido"."numero_guia" <> ''),
	CONSTRAINT "rvw_pedido_senas" CHECK ("pedido"."senias" <> ''),
	CONSTRAINT "rvw_estado" CHECK ("pedido"."estado" IN ('Pendiente', 'En proceso', 'Enviado', 'Entregado', 'Cancelado')),
	CONSTRAINT "rvw_metodo_pago" CHECK ("pedido"."metodo_pago" IN ('Tarjeta', 'Transferencia', 'SINPE', 'Efectivo')),
	CONSTRAINT "rvw_fecha_entrega" CHECK ("pedido"."fecha_entrega" >= "pedido"."fecha_solicitud")
);
--> statement-breakpoint
CREATE TABLE "producto" (
	"codigo_interno" varchar(50) PRIMARY KEY NOT NULL,
	"codigo_externo" varchar(50),
	"nombre" varchar(150) NOT NULL,
	"marca" varchar(60),
	"precio_venta" numeric(12, 2) NOT NULL,
	"costo_importacion" numeric(12, 2),
	"costo_item" numeric(12, 2) NOT NULL,
	"cantidad_disponible" integer DEFAULT 0 NOT NULL,
	"umbral_stock" integer DEFAULT 0 NOT NULL,
	"edad_minima" smallint,
	"edad_maxima" smallint,
	"permite_contra_pedido" boolean DEFAULT false NOT NULL,
	CONSTRAINT "rvw_producto_codigo_interno" CHECK ("producto"."codigo_interno" <> ''),
	CONSTRAINT "rvw_producto_codigo_externo" CHECK ("producto"."codigo_externo" IS NULL OR "producto"."codigo_externo" <> ''),
	CONSTRAINT "rvw_producto_nombre" CHECK ("producto"."nombre" <> ''),
	CONSTRAINT "rvw_producto_marca" CHECK ("producto"."marca" IS NULL OR "producto"."marca" <> ''),
	CONSTRAINT "rvw_precio_venta" CHECK ("producto"."precio_venta" >= 0),
	CONSTRAINT "rvw_costo_importacion" CHECK ("producto"."costo_importacion" >= 0),
	CONSTRAINT "rvw_costo_item" CHECK ("producto"."costo_item" >= 0),
	CONSTRAINT "rvw_cantidad_disponible" CHECK ("producto"."cantidad_disponible" >= 0),
	CONSTRAINT "rvw_umbral_stock" CHECK ("producto"."umbral_stock" >= 0),
	CONSTRAINT "rvw_edad_minima" CHECK ("producto"."edad_minima" >= 0),
	CONSTRAINT "rvw_edad_maxima" CHECK ("producto"."edad_maxima" >= 0),
	CONSTRAINT "rvw_rango_edad" CHECK ("producto"."edad_minima" <= "producto"."edad_maxima")
);
--> statement-breakpoint
CREATE TABLE "promocion" (
	"id_promocion" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "promocion_id_promocion_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"codigo_promocional" varchar(30),
	"porcentaje_descuento" numeric(5, 2) NOT NULL,
	"limite_descuento" numeric(12, 2),
	"nombre_categoria_cliente_elegible" varchar(20),
	"fecha_inicio" date NOT NULL,
	"fecha_fin" date NOT NULL,
	CONSTRAINT "promocion_codigo_promocional_key" UNIQUE("codigo_promocional"),
	CONSTRAINT "rvw_promocion_codigo" CHECK ("promocion"."codigo_promocional" <> ''),
	CONSTRAINT "rvw_porcentaje_descuento" CHECK ("promocion"."porcentaje_descuento" BETWEEN 0 AND 100),
	CONSTRAINT "rvw_limite_descuento" CHECK ("promocion"."limite_descuento" >= 0),
	CONSTRAINT "rvw_vigencia_promocion" CHECK ("promocion"."fecha_fin" >= "promocion"."fecha_inicio")
);
--> statement-breakpoint
CREATE TABLE "provincia" (
	"nombre_provincia" varchar(15) PRIMARY KEY NOT NULL,
	CONSTRAINT "rvw_provincia_nombre" CHECK ("provincia"."nombre_provincia" <> '')
);
--> statement-breakpoint
CREATE TABLE "subcategoria" (
	"nombre_categoria" varchar(50) NOT NULL,
	"nombre_subcategoria" varchar(50) NOT NULL,
	CONSTRAINT "subcategoria_pkey" PRIMARY KEY("nombre_categoria","nombre_subcategoria"),
	CONSTRAINT "rvw_subcategoria_nombre" CHECK ("subcategoria"."nombre_subcategoria" <> '')
);
--> statement-breakpoint
CREATE TABLE "usuario" (
	"nombre_usuario" varchar(30) PRIMARY KEY NOT NULL,
	"correo" varchar(254) NOT NULL,
	"contrasena" varchar(255) NOT NULL,
	CONSTRAINT "usuario_correo_key" UNIQUE("correo"),
	CONSTRAINT "rvw_usuario_nombre" CHECK ("usuario"."nombre_usuario" <> ''),
	CONSTRAINT "rvw_usuario_correo" CHECK ("usuario"."correo" <> ''),
	CONSTRAINT "rvw_usuario_contrasenia" CHECK ("usuario"."contrasena" <> '')
);
--> statement-breakpoint
ALTER TABLE "administrador" ADD CONSTRAINT "fk_administrador_usuario" FOREIGN KEY ("nombre_usuario") REFERENCES "public"."usuario"("nombre_usuario") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "aplica_a" ADD CONSTRAINT "fk_aplica_a_promocion" FOREIGN KEY ("id_promocion") REFERENCES "public"."promocion"("id_promocion") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "aplica_a" ADD CONSTRAINT "fk_aplica_a_producto" FOREIGN KEY ("codigo_interno") REFERENCES "public"."producto"("codigo_interno") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "canton" ADD CONSTRAINT "fk_canton_provincia" FOREIGN KEY ("nombre_provincia") REFERENCES "public"."provincia"("nombre_provincia") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "carrito" ADD CONSTRAINT "fk_carrito_cliente" FOREIGN KEY ("nombre_usuario") REFERENCES "public"."cliente"("nombre_usuario") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "clasifica" ADD CONSTRAINT "fk_clasifica_producto" FOREIGN KEY ("codigo_interno") REFERENCES "public"."producto"("codigo_interno") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "clasifica" ADD CONSTRAINT "fk_clasifica_subcategoria" FOREIGN KEY ("nombre_categoria","nombre_subcategoria") REFERENCES "public"."subcategoria"("nombre_categoria","nombre_subcategoria") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cliente" ADD CONSTRAINT "fk_cliente_usuario" FOREIGN KEY ("nombre_usuario") REFERENCES "public"."usuario"("nombre_usuario") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "cliente" ADD CONSTRAINT "fk_cliente_categoria" FOREIGN KEY ("nombre_categoria_cliente") REFERENCES "public"."categoria_cliente"("nombre_categoria_cliente") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "condicion_promocion" ADD CONSTRAINT "fk_condicion_promocion" FOREIGN KEY ("id_promocion") REFERENCES "public"."promocion"("id_promocion") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detalle_carrito" ADD CONSTRAINT "fk_detalle_carrito_carrito" FOREIGN KEY ("nombre_usuario") REFERENCES "public"."carrito"("nombre_usuario") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detalle_carrito" ADD CONSTRAINT "fk_detalle_carrito_producto" FOREIGN KEY ("codigo_interno") REFERENCES "public"."producto"("codigo_interno") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "fk_detalle_pedido_pedido" FOREIGN KEY ("numero_guia") REFERENCES "public"."pedido"("numero_guia") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "detalle_pedido" ADD CONSTRAINT "fk_detalle_pedido_producto" FOREIGN KEY ("codigo_interno") REFERENCES "public"."producto"("codigo_interno") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "distrito" ADD CONSTRAINT "fk_distrito_canton" FOREIGN KEY ("nombre_canton") REFERENCES "public"."canton"("nombre_canton") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "imagen_producto" ADD CONSTRAINT "fk_imagen_producto" FOREIGN KEY ("codigo_interno") REFERENCES "public"."producto"("codigo_interno") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "pedido" ADD CONSTRAINT "fk_pedido_cliente" FOREIGN KEY ("nombre_usuario") REFERENCES "public"."cliente"("nombre_usuario") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "pedido" ADD CONSTRAINT "fk_pedido_distrito" FOREIGN KEY ("nombre_canton","nombre_distrito") REFERENCES "public"."distrito"("nombre_canton","nombre_distrito") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "promocion" ADD CONSTRAINT "fk_promocion_categoria_cliente" FOREIGN KEY ("nombre_categoria_cliente_elegible") REFERENCES "public"."categoria_cliente"("nombre_categoria_cliente") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "subcategoria" ADD CONSTRAINT "fk_subcategoria_categoria" FOREIGN KEY ("nombre_categoria") REFERENCES "public"."categoria"("nombre_categoria") ON DELETE restrict ON UPDATE cascade;