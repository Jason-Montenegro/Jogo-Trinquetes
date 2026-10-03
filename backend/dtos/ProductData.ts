import { type Request } from "express";

import { type Category } from "../models/Product.ts";

// helper function to keep them trimmed
const trimmed = <T>(value: T): T =>
  typeof value === "string" ? (value.trim() as T) : value;

export default class ProductData {
  public readonly internalCode?: string; // SKU
  public readonly externalCode?: string; // codigo_item
  public readonly category?: Category; // familia
  public readonly name?: string; // descripcion_corta
  public readonly availableQuantity?: number; // cantidad_disponible
  public readonly description?: string; // descripcion

  public readonly itemCost?: number; // costo_item USD
  public readonly importationCost?: number; // % costo_importacion
  public readonly profitMargin?: number; // % margen_ganancia

  public readonly stockThreshold?: number; // umbral_stock
  public readonly allowsBackToBack?: boolean; // venta a contra pedido
  public readonly active?: boolean; // only used on updates

  public readonly missingFields: string[] = [];

  constructor(req: Request) {
    const body = req.body ?? {};
    // internalCode is optional: it is auto-generated from the category when omitted
    const requiredFields = [
      "externalCode",
      "category",
      "name",
      "availableQuantity",
      "description",
      "itemCost",
      "importationCost",
      "profitMargin",
      "stockThreshold",
      "allowsBackToBack",
    ];

    this.missingFields = requiredFields.filter(
      (field) => body[field] === undefined || body[field] === null,
    );

    // internalCode should arrive as a URL param
    this.internalCode = trimmed(req.params?.id ?? body.internalCode);
    this.externalCode = trimmed(body.externalCode);
    this.category = trimmed(body.category);
    this.name = trimmed(body.name);
    this.availableQuantity = body.availableQuantity;
    this.description = trimmed(body.description);
    this.itemCost = body.itemCost;
    this.importationCost = body.importationCost;
    this.profitMargin = body.profitMargin;
    this.stockThreshold = body.stockThreshold;
    this.allowsBackToBack = body.allowsBackToBack;
    this.active = body.active;
  }
}
