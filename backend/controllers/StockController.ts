import { type Request, type Response } from "express";
import StockService from "../services/StockService.ts";
import StockUpdateData from "../dtos/StockUpdateData.ts";
import { ProductIdData } from "../dtos/ProductData.ts";
import { type SessionUser } from "../models/SessionToken.ts";
import { handleError } from "../errors/handleError.ts";

const getStockHistory = async (req: Request, res: Response) => {
  try {
    const history = await StockService.getStockHistory(
      new ProductIdData(req.params.id),
    );
    res.status(200).json(history);
  } catch (error) {
    handleError(error, res);
  }
};

const recordStockUpdate = async (req: Request, res: Response) => {
  try {
    const data = new StockUpdateData(req.params.id, req.body ?? {});
    const admin = res.locals.user as SessionUser;
    const result = await StockService.recordStockUpdate(data, admin.username);
    res.status(201).json(result);
  } catch (error) {
    handleError(error, res);
  }
};

export { getStockHistory, recordStockUpdate };
