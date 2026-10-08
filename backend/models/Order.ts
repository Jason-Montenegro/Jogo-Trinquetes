export type Address = {
  canton: string;
  district: string;
  addressLine1: string;
  addressLine2?: string;
};

export type Order = {
  trackingNumber: string;
  customerUser: string;
  orderDate: Date;
  deliveryDate: Date;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  paymentMethod: "card" | "bank_transfer" | "sinpe" | "cash";
  address: Address;
  items: OrderItem[] | null;
};

export type OrderItem = {
  orderTrackingNumber: string;
  productInternalCode: string;
  quantity: number;
  unitPrice: number;
  allowsBackToBack: boolean; // means "contrapedido"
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
