import Dto from "./Dto.ts";
import { InvalidOrderUpdateError } from "../errors/OrderErrors.ts";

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

  constructor(body: { status?: unknown; deliveryDate?: unknown }) {
    super();
    this.status = this.validateStatus(body.status);
    this.deliveryDate = this.validateDeliveryDate(body.deliveryDate);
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
