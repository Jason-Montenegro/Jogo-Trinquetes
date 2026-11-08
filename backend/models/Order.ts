export type Address = {
  canton: string;
  district: string;
  addressLine1: string;
};

export type OrderStatus =
  "pending" | "processing" | "shipped" | "delivered" | "cancelled";

export type PaymentMethod = "card" | "bank_transfer" | "sinpe" | "cash";

export type Order = {
  trackingNumber: string;
  customerUser: string;
  orderDate: Date;
  deliveryDate: Date | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  address: Address;
  items: OrderItem[] | null;
};

export type OrderItem = {
  productInternalCode: string;
  quantity: number;
  unitPrice: number;
  allowsBackToBack: boolean; // means "contrapedido"
  productDeleted: boolean; // the product was permanently deleted after the order
};

export type ShoppingCart = {
  customerUser: string;
  items: ShoppingCartItem[];
};

export type ShoppingCartItem = {
  customerUser: string;
  productInternalCode: string;
  quantity: number;
};
