import Dto from "./Dto.ts";
import type { ItemChange } from "../repositories/AdminOrderItems.ts";
import {
  OrderItemsError,
  InvalidOrderUpdateError,
} from "../errors/OrderErrors.ts";

export const ORDER_STATUSES = [
  "Pendiente",
  "En proceso",
  "Enviado",
  "Entregado",
  "Cancelado",
] as const;
export type OrderStatusName = (typeof ORDER_STATUSES)[number];

// body of PATCH /orders/view/:trackingNumber; deliveryDate is YYYY-MM-DD or null
export default class AdminOrderUpdateData extends Dto {
  public readonly status: OrderStatusName | undefined;
  public readonly deliveryDate: string | null | undefined;

  public readonly items: ItemChange[];

  constructor(body: {
    status?: unknown;
    deliveryDate?: unknown;
    items?: unknown;
  }) {
    super();
    this.status = this.validateStatus(body.status);
    this.deliveryDate = this.validateDeliveryDate(body.deliveryDate);
    this.items = this.validateItems(body.items);
  }

  private validateItems(items: unknown): ItemChange[] {
    if (items === undefined) return [];
    if (!Array.isArray(items) || items.length > 500)
      throw new OrderItemsError("Invalid list of order items");
    return items.map((item): ItemChange => {
      const quantity = item?.quantity;
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > 2147483647)
        throw new OrderItemsError("Invalid quantity");
      if (Number.isInteger(item?.id) && item.id > 0)
        return { id: item.id, quantity };
      if (
        typeof item?.internalCode === "string" &&
        item.internalCode.trim() &&
        item.internalCode.length <= 50 &&
        quantity > 0
      )
        return { internalCode: item.internalCode.trim(), quantity };
      throw new OrderItemsError("Invalid product or order line");
    });
  }

  private validateStatus(status: unknown): OrderStatusName | undefined {
    if (ORDER_STATUSES.includes(status as OrderStatusName))
      return status as OrderStatusName;
    this.validationErrors.push(
      new InvalidOrderUpdateError(
        "INVALID_ORDER_STATUS",
        `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
      ),
    );
    return undefined;
  }

  private validateDeliveryDate(date: unknown): string | null | undefined {
    if (date === null || date === "") return null;
    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const parsed = new Date(`${date}T00:00:00Z`);
      if (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().startsWith(date)
      )
        return date;
    }
    this.validationErrors.push(
      new InvalidOrderUpdateError(
        "INVALID_DELIVERY_DATE",
        "Delivery date must be YYYY-MM-DD or empty",
      ),
    );
    return undefined;
  }
}
