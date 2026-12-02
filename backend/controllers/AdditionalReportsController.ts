import type { Request, Response } from "express";
import { handleError } from "../errors/handleError.ts";
import SalesByPeriodQuery from "../dtos/SalesByPeriodQuery.ts";
import {
  clientFamilyMatrix,
  inventoryValue,
  marginByFamily,
  orderHistory,
} from "../repositories/AdditionalReportsRepository.ts";

export async function getClientFamilyMatrix(req: Request, res: Response) {
  try {
    const query = new SalesByPeriodQuery({ ...req.query, groupBy: "month" });
    query.assertValid();
    res.json(await clientFamilyMatrix(query.from, query.to));
  } catch (error) {
    handleError(error, res);
  }
}

export async function getMarginByFamily(req: Request, res: Response) {
  try {
    const query = new SalesByPeriodQuery({ ...req.query, groupBy: "month" });
    query.assertValid();
    res.json(await marginByFamily(query.from, query.to));
  } catch (error) {
    handleError(error, res);
  }
}

export async function getInventoryValue(_req: Request, res: Response) {
  try {
    res.json(await inventoryValue());
  } catch (error) {
    handleError(error, res);
  }
}

export async function getOrderHistory(req: Request, res: Response) {
  try {
    res.json(await orderHistory(String(req.params.trackingNumber)));
  } catch (error) {
    handleError(error, res);
  }
}
