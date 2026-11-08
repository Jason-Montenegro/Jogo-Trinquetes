// Stock moves like a bank account: "add" deposits units, "remove" withdraws them.
export const STOCK_OPERATIONS = ["add", "remove"] as const;
export type StockOperation = (typeof STOCK_OPERATIONS)[number];

export const STOCK_OPERATION_LABELS: Record<StockOperation, string> = {
  add: "Entrada",
  remove: "Salida",
};

// The backend's integer limit for a quantity and for the stock itself.
export const MAX_STOCK = 2_147_483_647;

// POST /admin/products/:id/stock
export interface ApiStockUpdateBody {
  operation: StockOperation;
  quantity: number;
  date: string; // YYYY-MM-DD
}

export interface ApiStockUpdate {
  id: number;
  operation: StockOperation;
  quantity: number;
  date: string;
  recordedAt: string;
  recordedBy: string;
}

export interface ApiStockUpdateResponse {
  update: ApiStockUpdate;
  availableQuantity: number; // the stock after the update
}

export const todayInCostaRica = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica" }).format(
    new Date(),
  );
