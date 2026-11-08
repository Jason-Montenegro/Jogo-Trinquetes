// "add" puts units into the product and "remove" takes them out, like the
// deposits and withdrawals of a bank account; quantity is always positive
export const STOCK_OPERATIONS = ["add", "remove"] as const;
export type StockOperation = (typeof STOCK_OPERATIONS)[number];

export const MAX_STOCK = 2_147_483_647;

export type StockUpdateRecord = {
  id: number;
  operation: StockOperation;
  quantity: number;
  date: string; // YYYY-MM-DD, when the stock moved, chosen by the admin
  recordedAt: string; // when it was registered, set by the server
  recordedBy: string;
};

export type StockHistory = {
  internalCode: string;
  availableQuantity: number;
  totalAdded: number;
  totalRemoved: number;
  updates: StockUpdateRecord[];
};

export const stockDelta = (operation: StockOperation, quantity: number) =>
  operation === "add" ? quantity : -quantity;

export const todayInCostaRica = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Costa_Rica",
  }).format(new Date());
