import type { Order } from "./Order.ts";

const promotionIdGenerator = () => {
  const timestamp = Date.now().toString(36);
  const randomString = Math.random().toString(36).substring(2, 8);
  return `${timestamp}-${randomString}`;
};

export default abstract class Promotion {
  public readonly id: string;
  public readonly name: string;
  public readonly promoCode: string;
  public readonly discountPercentage: number;
  public readonly discountLimit: number;
  public readonly eligibleClientType: "regular" | "frequent" | "all";
  public readonly description: string;

  constructor(
    name: string,
    promoCode: string,
    discountPercentage: number,
    discountLimit: number,
    eligibleClientType: "regular" | "frequent" | "all",
    description: string,
  ) {
    if (!promoCode || promoCode.trim() === "") {
      throw new Error("Promo code cannot be empty");
    }
    if (discountPercentage < 0 || discountPercentage > 100) {
      throw new Error("Discount percentage must be between 0 and 100");
    }

    if (discountLimit < 0) {
      throw new Error("Discount limit must be a positive number");
    }

    this.id = promotionIdGenerator();
    this.name = name;
    this.promoCode = promoCode;
    this.discountPercentage = discountPercentage;
    this.discountLimit = discountLimit;
    this.eligibleClientType = eligibleClientType;
    this.description = description;
  }

  abstract apply(order: Order): Order;
}
