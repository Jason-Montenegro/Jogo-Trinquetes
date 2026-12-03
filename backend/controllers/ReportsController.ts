import { type Request, type Response } from "express";
import ReportsService from "../services/ReportsService.ts";
import SalesByPeriodQuery from "../dtos/SalesByPeriodQuery.ts";
import SalesByClientQuery from "../dtos/SalesByClientQuery.ts";
import ReportRangeQuery from "../dtos/ReportRangeQuery.ts";
import { handleError } from "../errors/handleError.ts";

const getSalesByPeriod = async (req: Request, res: Response) => {
  try {
    const query = new SalesByPeriodQuery(req.query);
    res.status(200).json(await ReportsService.salesByPeriod(query));
  } catch (error) {
    handleError(error, res);
  }
};

const getSalesByClient = async (req: Request, res: Response) => {
  try {
    const query = new SalesByClientQuery(req.query);
    res.status(200).json(await ReportsService.salesByClient(query));
  } catch (error) {
    handleError(error, res);
  }
};

const getSalesByFamily = async (req: Request, res: Response) => {
  try {
    const query = new ReportRangeQuery(req.query);
    res.status(200).json(await ReportsService.salesByFamily(query));
  } catch (error) {
    handleError(error, res);
  }
};

export { getSalesByClient, getSalesByFamily, getSalesByPeriod };
