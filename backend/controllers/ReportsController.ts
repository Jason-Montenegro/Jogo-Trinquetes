import { type Request, type Response } from "express";
import ReportsService from "../services/ReportsService.ts";
import SalesByPeriodQuery from "../dtos/SalesByPeriodQuery.ts";
import { handleError } from "../errors/handleError.ts";

const getSalesByPeriod = async (req: Request, res: Response) => {
  try {
    const query = new SalesByPeriodQuery(req.query);
    res.status(200).json(await ReportsService.salesByPeriod(query));
  } catch (error) {
    handleError(error, res);
  }
};

export { getSalesByPeriod };
