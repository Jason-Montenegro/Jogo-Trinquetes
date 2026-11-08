import StockRepository from "../repositories/StockRepository.ts";
import ProductRepository from "../repositories/ProductRepository.ts";
import StockUpdateData from "../dtos/StockUpdateData.ts";
import { ProductIdData } from "../dtos/ProductData.ts";
import {
  type StockHistory,
  type StockUpdateRecord,
} from "../models/StockUpdate.ts";
import { UnknownProductError } from "../errors/ProductQueryErrors.ts";
import {
  InsufficientStockError,
  StockLimitExceededError,
} from "../errors/StockErrors.ts";

const StockService = {
  // recordedBy comes from the session, never from the request body
  recordStockUpdate: async (
    data: StockUpdateData,
    recordedBy: string,
  ): Promise<{ update: StockUpdateRecord; availableQuantity: number }> => {
    data.assertValid();
    const result = await StockRepository.record(
      data.internalCode,
      { operation: data.operation, quantity: data.quantity, date: data.date },
      recordedBy,
    );
    switch (result.status) {
      case "not_found":
        throw new UnknownProductError(data.internalCode);
      case "insufficient":
        throw new InsufficientStockError(
          data.internalCode,
          result.availableQuantity,
          data.quantity,
        );
      case "limit_exceeded":
        throw new StockLimitExceededError(data.internalCode);
      case "recorded":
        return {
          update: result.update,
          availableQuantity: result.availableQuantity,
        };
    }
  },

  getStockHistory: async (data: ProductIdData): Promise<StockHistory> => {
    data.assertValid();
    const product = await ProductRepository.findById(data.internalCode);
    if (!product) throw new UnknownProductError(data.internalCode);
    const updates = await StockRepository.findByProduct(data.internalCode);
    const total = (operation: StockUpdateRecord["operation"]) =>
      updates
        .filter((update) => update.operation === operation)
        .reduce((sum, update) => sum + update.quantity, 0);
    return {
      internalCode: product.internalCode,
      availableQuantity: product.availableQuantity,
      totalAdded: total("add"),
      totalRemoved: total("remove"),
      updates,
    };
  },
};

export default StockService;
