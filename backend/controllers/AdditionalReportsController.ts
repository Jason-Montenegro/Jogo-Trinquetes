import type { Request, Response } from "express";
import { handleError } from "../errors/handleError.ts";
import SalesByPeriodQuery from "../dtos/SalesByPeriodQuery.ts";
import TopProductsQuery from "../dtos/TopProductsQuery.ts";
import { todayInCostaRica } from "../models/StockUpdate.ts";
import {
  clientFamilyMatrix,
  inventoryValue,
  marginByFamily,
  topProducts,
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

export async function getTopProducts(req: Request, res: Response) {
  try {
    const query = new TopProductsQuery(req.query);
    query.assertValid();
    res.json(
      await topProducts(query.from, query.to, query.days, todayInCostaRica()),
    );
  } catch (error) {
    handleError(error, res);
  }
}

export async function getInventoryValue(req: Request, res: Response) {
  try {
    const query = new SalesByPeriodQuery({
      from: req.query.to,
      to: req.query.to,
      groupBy: "month",
    });
    query.assertValid();
    res.json(await inventoryValue(query.to));
  } catch (error) {
    handleError(error, res);
  }
}
