// Los nombres en TypeScript usan camelCase; en PostgreSQL se mantiene snake_case.
// numeric se maneja como string para conservar la precisión decimal.
// date se maneja como string YYYY-MM-DD, sin conversión a zonas horarias.

import { sql } from "drizzle-orm";
import {
  pgTable,
  varchar,
  text,
  integer,
  numeric,
  boolean,
  date,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
  unique,
  foreignKey,
  check,
} from "drizzle-orm/pg-core";

export const usuario = pgTable(
  "usuario",
  {
    nombreUsuario: varchar("nombre_usuario", { length: 30 }).primaryKey(),
    correo: varchar("correo", { length: 254 })
      .notNull()
      .unique("usuario_correo_key"),
    contrasena: varchar("contrasena", { length: 255 }).notNull(),
  },
  (table) => [
    check("rvw_usuario_nombre", sql`${table.nombreUsuario} <> ''`),
    check("rvw_usuario_correo", sql`${table.correo} <> ''`),
    check("rvw_usuario_contrasenia", sql`${table.contrasena} <> ''`),
  ],
);

export const categoriaCliente = pgTable(
  "categoria_cliente",
  {
    nombreCategoriaCliente: varchar("nombre_categoria_cliente", {
      length: 20,
    }).primaryKey(),
  },
  (table) => [
    check(
      "rvw_categoria_cliente_nombre",
      sql`${table.nombreCategoriaCliente} <> ''`,
    ),
  ],
);

export const cliente = pgTable(
  "cliente",
  {
    nombreUsuario: varchar("nombre_usuario", { length: 30 }).primaryKey(),
    identificacion: varchar("identificacion", { length: 30 })
      .notNull()
      .unique("cliente_identificacion_key"),
    nombreCompleto: varchar("nombre_completo", { length: 150 }).notNull(),
    telefono: varchar("telefono", { length: 20 }),
    nombreCategoriaCliente: varchar("nombre_categoria_cliente", {
      length: 20,
    }).notNull(),
    // USD; positive when the store owes the client, negative when the client owes
    // the store. It only changes through movimiento_credito (migration 0012)
    credito: numeric("credito", { precision: 12, scale: 2 })
      .notNull()
      .default("0"),
  },
  (table) => [
    foreignKey({
      name: "fk_cliente_usuario",
      columns: [table.nombreUsuario],
      foreignColumns: [usuario.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      name: "fk_cliente_categoria",
      columns: [table.nombreCategoriaCliente],
      foreignColumns: [categoriaCliente.nombreCategoriaCliente],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check("rvw_cliente_identificacion", sql`${table.identificacion} <> ''`),
    check("rvw_cliente_nombre", sql`${table.nombreCompleto} <> ''`),
    check(
      "rvw_cliente_telefono",
      sql`${table.telefono} IS NULL OR ${table.telefono} <> ''`,
    ),
  ],
);

export const administrador = pgTable(
  "administrador",
  {
    nombreUsuario: varchar("nombre_usuario", { length: 30 }).primaryKey(),
  },
  (table) => [
    foreignKey({
      name: "fk_administrador_usuario",
      columns: [table.nombreUsuario],
      foreignColumns: [usuario.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

export const provincia = pgTable(
  "provincia",
  {
    nombreProvincia: varchar("nombre_provincia", { length: 15 }).primaryKey(),
  },
  (table) => [
    check("rvw_provincia_nombre", sql`${table.nombreProvincia} <> ''`),
  ],
);

export const canton = pgTable(
  "canton",
  {
    nombreCanton: varchar("nombre_canton", { length: 30 }).primaryKey(),
    nombreProvincia: varchar("nombre_provincia", { length: 15 }).notNull(),
  },
  (table) => [
    foreignKey({
      name: "fk_canton_provincia",
      columns: [table.nombreProvincia],
      foreignColumns: [provincia.nombreProvincia],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check("rvw_canton_nombre", sql`${table.nombreCanton} <> ''`),
  ],
);

export const distrito = pgTable(
  "distrito",
  {
    nombreCanton: varchar("nombre_canton", { length: 30 }).notNull(),
    nombreDistrito: varchar("nombre_distrito", { length: 40 }).notNull(),
  },
  (table) => [
    primaryKey({
      name: "distrito_pkey",
      columns: [table.nombreCanton, table.nombreDistrito],
    }),
    foreignKey({
      name: "fk_distrito_canton",
      columns: [table.nombreCanton],
      foreignColumns: [canton.nombreCanton],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check("rvw_distrito_nombre", sql`${table.nombreDistrito} <> ''`),
  ],
);

// los porcentajes de la categoría se copian a sus productos
export const categoria = pgTable(
  "categoria",
  {
    nombreCategoria: varchar("nombre_categoria", { length: 50 }).primaryKey(),
    abreviatura: varchar("abreviatura", { length: 10 })
      .notNull()
      .unique("categoria_abreviatura_key"),
    costoImportacion: numeric("costo_importacion", { precision: 12, scale: 2 })
      .notNull()
      .default("0"),
    margenGanancia: numeric("margen_ganancia", { precision: 5, scale: 2 })
      .notNull()
      .default("0"),
    activo: boolean("activo").notNull().default(true),
  },
  (table) => [
    check("rvw_categoria_nombre", sql`${table.nombreCategoria} <> ''`),
    check("rvw_categoria_abreviatura", sql`${table.abreviatura} <> ''`),
    check(
      "rvw_categoria_costo_importacion",
      sql`${table.costoImportacion} >= 0`,
    ),
    check("rvw_categoria_margen_ganancia", sql`${table.margenGanancia} >= 0`),
  ],
);

export const producto = pgTable(
  "producto",
  {
    codigoInterno: varchar("codigo_interno", { length: 50 }).primaryKey(),
    codigoExterno: varchar("codigo_externo", { length: 50 }),
    nombre: varchar("nombre", { length: 150 }).notNull(),
    descripcion: text("descripcion").notNull(),
    costoImportacion: numeric("costo_importacion", { precision: 12, scale: 2 }),
    costoItem: numeric("costo_item", { precision: 12, scale: 2 }).notNull(),
    margenGanancia: numeric("margen_ganancia", {
      precision: 5,
      scale: 2,
    }).notNull(),
    cantidadDisponible: integer("cantidad_disponible").notNull().default(0),
    umbralStock: integer("umbral_stock").notNull().default(0),
    permiteContraPedido: boolean("permite_contra_pedido")
      .notNull()
      .default(false),
    activo: boolean("activo").notNull().default(true),
    fechaCreacion: timestamp("fecha_creacion", { mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("rvw_producto_codigo_interno", sql`${table.codigoInterno} <> ''`),
    check(
      "rvw_producto_codigo_externo",
      sql`${table.codigoExterno} IS NULL OR ${table.codigoExterno} <> ''`,
    ),
    check("rvw_producto_nombre", sql`${table.nombre} <> ''`),
    check("rvw_producto_descripcion", sql`${table.descripcion} <> ''`),
    check("rvw_costo_importacion", sql`${table.costoImportacion} >= 0`),
    check("rvw_costo_item", sql`${table.costoItem} >= 0`),
    check("rvw_margen_ganancia", sql`${table.margenGanancia} >= 0`),
    check("rvw_cantidad_disponible", sql`${table.cantidadDisponible} >= 0`),
    check("rvw_umbral_stock", sql`${table.umbralStock} >= 0`),
  ],
);

// Independent snapshot: deleting the original product must not delete its history.
export const productoEliminado = pgTable("producto_eliminado", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  codigoInterno: varchar("codigo_interno", { length: 50 }).notNull(),
  codigoExterno: varchar("codigo_externo", { length: 50 }),
  nombre: varchar("nombre", { length: 150 }).notNull(),
  descripcion: text("descripcion").notNull(),
  costoImportacion: numeric("costo_importacion", { precision: 12, scale: 2 }),
  costoItem: numeric("costo_item", { precision: 12, scale: 2 }).notNull(),
  margenGanancia: numeric("margen_ganancia", {
    precision: 5,
    scale: 2,
  }).notNull(),
  cantidadDisponible: integer("cantidad_disponible").notNull(),
  umbralStock: integer("umbral_stock").notNull(),
  permiteContraPedido: boolean("permite_contra_pedido").notNull(),
  activo: boolean("activo").notNull(),
  fechaCreacion: timestamp("fecha_creacion", { mode: "string" }).notNull(),
  categorias: jsonb("categorias").$type<string[]>().notNull(),
  imagenes: jsonb("imagenes")
    .$type<{ url: string; altText: string; isPrimary: boolean }[]>()
    .notNull(),
  fechaEliminacion: timestamp("fecha_eliminacion", { mode: "string" })
    .notNull()
    .defaultNow(),
  eliminadoPor: varchar("eliminado_por", { length: 30 }).notNull(),
});

export const productoEstadoInventario = pgTable(
  "producto_estado_inventario",
  {
    id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
    codigoInterno: varchar("codigo_interno", { length: 50 }).notNull(),
    fecha: timestamp("fecha", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    nombreProducto: varchar("nombre_producto", { length: 150 }).notNull(),
    nombreCategoria: varchar("nombre_categoria", { length: 50 }),
    cantidadDisponible: integer("cantidad_disponible").notNull(),
    umbralStock: integer("umbral_stock").notNull(),
    costoUnitario: numeric("costo_unitario", {
      precision: 12,
      scale: 2,
    }).notNull(),
    eliminado: boolean("eliminado").notNull().default(false),
  },
  (table) => [
    check(
      "rvw_producto_estado_inventario_cantidad",
      sql`${table.cantidadDisponible} >= 0`,
    ),
    check(
      "rvw_producto_estado_inventario_umbral",
      sql`${table.umbralStock} >= 0`,
    ),
    check(
      "rvw_producto_estado_inventario_costo",
      sql`${table.costoUnitario} >= 0`,
    ),
    index("producto_estado_inventario_codigo_fecha_idx").on(
      table.codigoInterno,
      table.fecha,
      table.id,
    ),
  ],
);

export const actualizacionStock = pgTable(
  "actualizacion_stock",
  {
    id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
    // null once the product is permanently deleted
    codigoInterno: varchar("codigo_interno", { length: 50 }),
    // the archive of the deleted product; codes can be reused after a
    // deletion, so the archive is linked by id, not by code
    idProductoEliminado: integer("id_producto_eliminado"),
    operacion: varchar("operacion", {
      length: 10,
      enum: ["Entrada", "Salida"],
    }).notNull(),
    cantidad: integer("cantidad").notNull(),
    // date the stock actually moved, chosen by the admin
    fechaActualizacion: date("fecha_actualizacion", {
      mode: "string",
    }).notNull(),
    // when it was recorded and by whom, set by the server
    fechaRegistro: timestamp("fecha_registro", { mode: "string" })
      .notNull()
      .defaultNow(),
    registradoPor: varchar("registrado_por", { length: 30 }).notNull(),
  },
  (table) => [
    foreignKey({
      name: "fk_actualizacion_stock_producto",
      columns: [table.codigoInterno],
      foreignColumns: [producto.codigoInterno],
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    foreignKey({
      name: "fk_actualizacion_stock_producto_eliminado",
      columns: [table.idProductoEliminado],
      foreignColumns: [productoEliminado.id],
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      name: "fk_actualizacion_stock_administrador",
      columns: [table.registradoPor],
      foreignColumns: [administrador.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check(
      "rvw_actualizacion_stock_operacion",
      sql`${table.operacion} IN ('Entrada', 'Salida')`,
    ),
    check("rvw_actualizacion_stock_cantidad", sql`${table.cantidad} > 0`),
    check(
      "rvw_actualizacion_stock_producto",
      sql`num_nonnulls(${table.codigoInterno}, ${table.idProductoEliminado}) >= 1`,
    ),
    index("actualizacion_stock_producto_idx").on(
      table.codigoInterno,
      table.fechaActualizacion,
    ),
    index("actualizacion_stock_producto_eliminado_idx").on(
      table.idProductoEliminado,
    ),
  ],
);

export const promocion = pgTable(
  "promocion",
  {
    idPromocion: integer("id_promocion")
      .generatedAlwaysAsIdentity()
      .primaryKey(),
    codigoPromocional: varchar("codigo_promocional", { length: 30 }).unique(
      "promocion_codigo_promocional_key",
    ),
    porcentajeDescuento: numeric("porcentaje_descuento", {
      precision: 5,
      scale: 2,
    }).notNull(),
    limiteDescuento: numeric("limite_descuento", { precision: 12, scale: 2 }),
    nombreCategoriaClienteElegible: varchar(
      "nombre_categoria_cliente_elegible",
      { length: 20 },
    ),
    fechaInicio: date("fecha_inicio", { mode: "string" }).notNull(),
    fechaFin: date("fecha_fin", { mode: "string" }).notNull(),
  },
  (table) => [
    foreignKey({
      name: "fk_promocion_categoria_cliente",
      columns: [table.nombreCategoriaClienteElegible],
      foreignColumns: [categoriaCliente.nombreCategoriaCliente],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check("rvw_promocion_codigo", sql`${table.codigoPromocional} <> ''`),
    check(
      "rvw_porcentaje_descuento",
      sql`${table.porcentajeDescuento} BETWEEN 0 AND 100`,
    ),
    check("rvw_limite_descuento", sql`${table.limiteDescuento} >= 0`),
    check(
      "rvw_vigencia_promocion",
      sql`${table.fechaFin} >= ${table.fechaInicio}`,
    ),
  ],
);

export const carrito = pgTable(
  "carrito",
  {
    nombreUsuario: varchar("nombre_usuario", { length: 30 }).primaryKey(),
  },
  (table) => [
    foreignKey({
      name: "fk_carrito_cliente",
      columns: [table.nombreUsuario],
      foreignColumns: [cliente.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

export const pedido = pgTable(
  "pedido",
  {
    numeroGuia: varchar("numero_guia", { length: 50 }).primaryKey(),
    nombreUsuario: varchar("nombre_usuario", { length: 30 }).notNull(),
    fechaSolicitud: date("fecha_solicitud", { mode: "string" })
      .notNull()
      .default(sql`CURRENT_DATE`),
    fechaEntrega: date("fecha_entrega", { mode: "string" }),
    estado: varchar("estado", {
      length: 15,
      enum: ["Pendiente", "En proceso", "Enviado", "Entregado", "Cancelado"],
    })
      .notNull()
      .default("Pendiente"),
    metodoPago: varchar("metodo_pago", {
      length: 15,
      enum: ["Tarjeta", "Transferencia", "SINPE", "Efectivo"],
    }).notNull(),
    nombreCanton: varchar("nombre_canton", { length: 30 }).notNull(),
    nombreDistrito: varchar("nombre_distrito", { length: 40 }).notNull(),
    senias: varchar("senias", { length: 255 }).notNull(),
    // the client's discount when the order was placed (frequent clients get one);
    // the line prices already have it applied
    porcentajeDescuento: numeric("porcentaje_descuento", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("0"),
  },
  (table) => [
    foreignKey({
      name: "fk_pedido_cliente",
      columns: [table.nombreUsuario],
      foreignColumns: [cliente.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      name: "fk_pedido_distrito",
      columns: [table.nombreCanton, table.nombreDistrito],
      foreignColumns: [distrito.nombreCanton, distrito.nombreDistrito],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    check("rvw_pedido_guia", sql`${table.numeroGuia} <> ''`),
    check("rvw_pedido_senas", sql`${table.senias} <> ''`),
    check(
      "rvw_estado",
      sql`${table.estado} IN ('Pendiente', 'En proceso', 'Enviado', 'Entregado', 'Cancelado')`,
    ),
    check(
      "rvw_metodo_pago",
      sql`${table.metodoPago} IN ('Tarjeta', 'Transferencia', 'SINPE', 'Efectivo')`,
    ),
    check(
      "rvw_fecha_entrega",
      sql`${table.fechaEntrega} >= ${table.fechaSolicitud}`,
    ),
    check(
      "rvw_pedido_porcentaje_descuento",
      sql`${table.porcentajeDescuento} BETWEEN 0 AND 100`,
    ),
    // newest-first order lists (read backwards) and date ranges in the reports
    index("pedido_fecha_idx").on(table.fechaSolicitud, table.numeroGuia),
    // a client's orders already in date order; also backs fk_pedido_cliente, so
    // renaming or deleting a client finds its orders without reading every order
    index("pedido_cliente_idx").on(
      table.nombreUsuario,
      table.fechaSolicitud,
      table.numeroGuia,
    ),
  ],
);

export const detalleCarrito = pgTable(
  "detalle_carrito",
  {
    nombreUsuario: varchar("nombre_usuario", { length: 30 }).notNull(),
    codigoInterno: varchar("codigo_interno", { length: 50 }).notNull(),
    cantidad: integer("cantidad").notNull(),
  },
  (table) => [
    check("detalle_carrito_cantidad_check", sql`${table.cantidad} > 0`),
    primaryKey({
      name: "detalle_carrito_pkey",
      columns: [table.nombreUsuario, table.codigoInterno],
    }),
    foreignKey({
      name: "fk_detalle_carrito_carrito",
      columns: [table.nombreUsuario],
      foreignColumns: [carrito.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      name: "fk_detalle_carrito_producto",
      columns: [table.codigoInterno],
      foreignColumns: [producto.codigoInterno],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

// Order lines outlive their product, like actualizacion_stock: deleting a product
// moves its lines to the archive (id_producto_eliminado) and empties codigo_interno.
export const auditoria = pgTable(
  "auditoria",
  {
    id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
    actor: text("actor"),
    accion: text("accion").notNull(),
    referencia: text("referencia"),
    datos: jsonb("datos").$type<Record<string, unknown>>(),
    fecha: timestamp("fecha", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("auditoria_referencia_idx").on(table.referencia, table.id)],
);

export const detallePedido = pgTable(
  "detalle_pedido",
  {
    numeroGuia: varchar("numero_guia", { length: 50 }).notNull(),
    // null once the product is permanently deleted
    codigoInterno: varchar("codigo_interno", { length: 50 }),
    cantidad: integer("cantidad").notNull(),
    // what the client paid per unit, after the order's discount
    precioUnitario: numeric("precio_unitario", {
      precision: 12,
      scale: 2,
    }).notNull(),
    // taken off each unit by the order's discount: the list price was
    // precio_unitario + descuento_unitario
    descuentoUnitario: numeric("descuento_unitario", {
      precision: 12,
      scale: 2,
    })
      .notNull()
      .default("0"),
    unidadesReservadas: integer("unidades_reservadas"),
    contraPedido: boolean("contra_pedido").notNull().default(false),
    // codigo_interno can be null, so it cannot be part of the primary key
    id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
    // the archive of the deleted product, linked by id because codes can be reused
    idProductoEliminado: integer("id_producto_eliminado"),
    // what the product was when it was sold, copied at checkout so later edits to
    // the product do not rewrite past orders or the reports built on them
    costoUnitario: numeric("costo_unitario", {
      precision: 12,
      scale: 2,
    }).notNull(), // item cost plus importation, without margin or tax
    margenGananciaVenta: numeric("margen_ganancia_venta", {
      precision: 5,
      scale: 2,
    }).notNull(),
    nombreProducto: varchar("nombre_producto", { length: 150 }).notNull(),
    // null only for lines older than this column whose family could not be recovered
    nombreCategoria: varchar("nombre_categoria", { length: 50 }),
  },
  (table) => [
    check("detalle_pedido_cantidad_check", sql`${table.cantidad} > 0`),
    // one line per product and sale values in an order, before and after the
    // product is deleted: units added to an order in process at a newer price
    // get their own line (migration 0016)
    unique("detalle_pedido_producto_unq").on(
      table.numeroGuia,
      table.codigoInterno,
      table.precioUnitario,
      table.descuentoUnitario,
      table.costoUnitario,
      table.margenGananciaVenta,
      table.nombreProducto,
      table.nombreCategoria,
    ),
    unique("detalle_pedido_producto_eliminado_unq").on(
      table.numeroGuia,
      table.idProductoEliminado,
      table.precioUnitario,
      table.descuentoUnitario,
      table.costoUnitario,
      table.margenGananciaVenta,
      table.nombreProducto,
      table.nombreCategoria,
    ),
    foreignKey({
      name: "fk_detalle_pedido_pedido",
      columns: [table.numeroGuia],
      foreignColumns: [pedido.numeroGuia],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      name: "fk_detalle_pedido_producto",
      columns: [table.codigoInterno],
      foreignColumns: [producto.codigoInterno],
    })
      .onUpdate("cascade")
      .onDelete("set null"),
    foreignKey({
      name: "fk_detalle_pedido_producto_eliminado",
      columns: [table.idProductoEliminado],
      foreignColumns: [productoEliminado.id],
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    check("rvw_precio_unitario", sql`${table.precioUnitario} >= 0`),
    check("rvw_descuento_unitario", sql`${table.descuentoUnitario} >= 0`),
    check("rvw_costo_unitario", sql`${table.costoUnitario} >= 0`),
    check("rvw_margen_ganancia_venta", sql`${table.margenGananciaVenta} >= 0`),
    check(
      "rvw_detalle_pedido_nombre_producto",
      sql`${table.nombreProducto} <> ''`,
    ),
    check(
      "rvw_detalle_pedido_producto",
      sql`num_nonnulls(${table.codigoInterno}, ${table.idProductoEliminado}) >= 1`,
    ),
    index("detalle_pedido_producto_idx").on(table.codigoInterno),
    index("detalle_pedido_producto_eliminado_idx").on(
      table.idProductoEliminado,
    ),
  ],
);

// One save of an order by an administrator; what changed is in cambio_pedido.
// Read only, like cambio_pedido and movimiento_credito (migration 0012).
export const modificacionPedido = pgTable(
  "modificacion_pedido",
  {
    id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
    numeroGuia: varchar("numero_guia", { length: 50 }).notNull(),
    registradoPor: varchar("registrado_por", { length: 30 }).notNull(),
    fecha: timestamp("fecha", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "fk_modificacion_pedido_pedido",
      columns: [table.numeroGuia],
      foreignColumns: [pedido.numeroGuia],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      name: "fk_modificacion_pedido_administrador",
      columns: [table.registradoPor],
      foreignColumns: [administrador.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("modificacion_pedido_pedido_idx").on(table.numeroGuia, table.id),
    index("modificacion_pedido_fecha_idx").on(table.fecha),
  ],
);

const ORDER_STATUSES = [
  "Pendiente",
  "En proceso",
  "Enviado",
  "Entregado",
  "Cancelado",
] as const;

// What changed in a modificacion_pedido: a product line (added when the previous
// quantity is 0, removed when the new one is 0), the status or the delivery date.
// Products are copied as text: the line and the product can both disappear later.
export const cambioPedido = pgTable(
  "cambio_pedido",
  {
    id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
    idModificacion: integer("id_modificacion").notNull(),
    tipo: varchar("tipo", {
      length: 10,
      enum: ["Producto", "Estado", "Entrega"],
    }).notNull(),
    codigoInterno: varchar("codigo_interno", { length: 50 }),
    nombreProducto: varchar("nombre_producto", { length: 150 }),
    precioUnitario: numeric("precio_unitario", { precision: 12, scale: 2 }),
    cantidadAnterior: integer("cantidad_anterior"),
    cantidadNueva: integer("cantidad_nueva"),
    estadoAnterior: varchar("estado_anterior", {
      length: 20,
      enum: ORDER_STATUSES,
    }),
    estadoNuevo: varchar("estado_nuevo", { length: 20, enum: ORDER_STATUSES }),
    fechaEntregaAnterior: date("fecha_entrega_anterior", { mode: "string" }),
    fechaEntregaNueva: date("fecha_entrega_nueva", { mode: "string" }),
  },
  (table) => [
    foreignKey({
      name: "fk_cambio_pedido_modificacion",
      columns: [table.idModificacion],
      foreignColumns: [modificacionPedido.id],
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    check(
      "rvw_cambio_pedido_producto",
      sql`(${table.tipo} = 'Producto') = (num_nonnulls(${table.codigoInterno}, ${table.nombreProducto}, ${table.precioUnitario}, ${table.cantidadAnterior}, ${table.cantidadNueva}) = 5)
        AND (${table.tipo} = 'Producto' OR num_nonnulls(${table.codigoInterno}, ${table.nombreProducto}, ${table.precioUnitario}, ${table.cantidadAnterior}, ${table.cantidadNueva}) = 0)
        AND ${table.precioUnitario} >= 0
        AND ${table.cantidadAnterior} >= 0
        AND ${table.cantidadNueva} >= 0
        AND ${table.cantidadAnterior} <> ${table.cantidadNueva}`,
    ),
    check(
      "rvw_cambio_pedido_estado",
      sql`(${table.tipo} = 'Estado') = (num_nonnulls(${table.estadoAnterior}, ${table.estadoNuevo}) = 2)
        AND (${table.tipo} = 'Estado' OR num_nonnulls(${table.estadoAnterior}, ${table.estadoNuevo}) = 0)
        AND ${table.estadoAnterior} <> ${table.estadoNuevo}`,
    ),
    check(
      "rvw_cambio_pedido_entrega",
      sql`CASE WHEN ${table.tipo} = 'Entrega'
        THEN ${table.fechaEntregaAnterior} IS DISTINCT FROM ${table.fechaEntregaNueva}
        ELSE num_nonnulls(${table.fechaEntregaAnterior}, ${table.fechaEntregaNueva}) = 0 END`,
    ),
    index("cambio_pedido_modificacion_idx").on(table.idModificacion),
  ],
);

// The credit account of each client. The database sets saldo, the balance after the
// movement, and adds monto to cliente.credito (migration 0012). Movements caused by a
// change to an order point to that change.
export const movimientoCredito = pgTable(
  "movimiento_credito",
  {
    id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
    nombreUsuario: varchar("nombre_usuario", { length: 30 }).notNull(),
    // USD; positive in the client's favour, negative when the client owes it
    monto: numeric("monto", { precision: 12, scale: 2 }).notNull(),
    saldo: numeric("saldo", { precision: 12, scale: 2 }).notNull(),
    motivo: varchar("motivo", { length: 255 }).notNull(),
    fecha: timestamp("fecha", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    numeroGuia: varchar("numero_guia", { length: 50 }),
    idCambio: integer("id_cambio"),
    registradoPor: varchar("registrado_por", { length: 30 }),
  },
  (table) => [
    foreignKey({
      name: "fk_movimiento_credito_cliente",
      columns: [table.nombreUsuario],
      foreignColumns: [cliente.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      name: "fk_movimiento_credito_pedido",
      columns: [table.numeroGuia],
      foreignColumns: [pedido.numeroGuia],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({
      name: "fk_movimiento_credito_cambio",
      columns: [table.idCambio],
      foreignColumns: [cambioPedido.id],
    })
      .onUpdate("restrict")
      .onDelete("restrict"),
    foreignKey({
      name: "fk_movimiento_credito_administrador",
      columns: [table.registradoPor],
      foreignColumns: [administrador.nombreUsuario],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
    // a change causes at most one movement
    unique("movimiento_credito_cambio_unq").on(table.idCambio),
    check("rvw_movimiento_credito_monto", sql`${table.monto} <> 0`),
    check("rvw_movimiento_credito_motivo", sql`${table.motivo} <> ''`),
    check(
      "rvw_movimiento_credito_cambio",
      sql`${table.idCambio} IS NULL OR num_nonnulls(${table.numeroGuia}, ${table.registradoPor}) = 2`,
    ),
    index("movimiento_credito_cliente_idx").on(table.nombreUsuario, table.id),
    index("movimiento_credito_pedido_idx").on(table.numeroGuia),
  ],
);

// every product needs a row here: the constraint triggers rvw_producto_categoria
// and rvw_clasifica_categoria (migration 0004) check it when the transaction commits
export const clasifica = pgTable(
  "clasifica",
  {
    codigoInterno: varchar("codigo_interno", { length: 50 }).notNull(),
    nombreCategoria: varchar("nombre_categoria", { length: 50 }).notNull(),
  },
  (table) => [
    primaryKey({
      name: "clasifica_pkey",
      columns: [table.codigoInterno, table.nombreCategoria],
    }),
    foreignKey({
      name: "fk_clasifica_producto",
      columns: [table.codigoInterno],
      foreignColumns: [producto.codigoInterno],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      name: "fk_clasifica_categoria",
      columns: [table.nombreCategoria],
      foreignColumns: [categoria.nombreCategoria],
    })
      .onUpdate("cascade")
      .onDelete("restrict"),
  ],
);

export const aplicaA = pgTable(
  "aplica_a",
  {
    idPromocion: integer("id_promocion").notNull(),
    codigoInterno: varchar("codigo_interno", { length: 50 }).notNull(),
  },
  (table) => [
    primaryKey({
      name: "aplica_a_pkey",
      columns: [table.idPromocion, table.codigoInterno],
    }),
    foreignKey({
      name: "fk_aplica_a_promocion",
      columns: [table.idPromocion],
      foreignColumns: [promocion.idPromocion],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({
      name: "fk_aplica_a_producto",
      columns: [table.codigoInterno],
      foreignColumns: [producto.codigoInterno],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
  ],
);

export const imagenProducto = pgTable(
  "imagen_producto",
  {
    codigoInterno: varchar("codigo_interno", { length: 50 }).notNull(),
    url: varchar("url", { length: 500 }).notNull(),
    altText: varchar("alt_text", { length: 255 }).notNull(),
    esPrincipal: boolean("es_principal").notNull().default(false),
  },
  (table) => [
    primaryKey({
      name: "imagen_producto_pkey",
      columns: [table.codigoInterno, table.url],
    }),
    uniqueIndex("imagen_producto_principal_key")
      .on(table.codigoInterno)
      .where(sql`${table.esPrincipal}`),
    foreignKey({
      name: "fk_imagen_producto",
      columns: [table.codigoInterno],
      foreignColumns: [producto.codigoInterno],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    check("rvw_imagen_url", sql`${table.url} <> ''`),
    check("rvw_imagen_alt_text", sql`${table.altText} <> ''`),
  ],
);

export const condicionPromocion = pgTable(
  "condicion_promocion",
  {
    idPromocion: integer("id_promocion").notNull(),
    condicion: varchar("condicion", { length: 255 }).notNull(),
  },
  (table) => [
    primaryKey({
      name: "condicion_promocion_pkey",
      columns: [table.idPromocion, table.condicion],
    }),
    foreignKey({
      name: "fk_condicion_promocion",
      columns: [table.idPromocion],
      foreignColumns: [promocion.idPromocion],
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    check("rvw_condicion", sql`${table.condicion} <> ''`),
  ],
);
