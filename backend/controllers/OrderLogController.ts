import type { Request, Response } from "express";
import { handleError } from "../errors/handleError.ts";
import OrderLogQuery from "../dtos/OrderLogQuery.ts";
import OrderLogRepository from "../repositories/OrderLogRepository.ts";
import { UnknownClientError } from "../errors/ClientErrors.ts";

export async function getOrderHistory(req: Request, res: Response) {
  try {
    res.json(
      await OrderLogRepository.history(String(req.params.trackingNumber)),
    );
  } catch (error) {
    handleError(error, res);
  }
}

export async function getClientCredit(req: Request, res: Response) {
  try {
    const username = String(req.params.username);
    const account = await OrderLogRepository.creditAccount(username);
    if (!account) throw new UnknownClientError(username);
    res.json(account);
  } catch (error) {
    handleError(error, res);
  }
}

export async function getOrderLog(req: Request, res: Response) {
  try {
    const query = new OrderLogQuery(req.query);
    query.assertValid();
    const { items, total } = await OrderLogRepository.log(query);
    res.json({
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    });
  } catch (error) {
    handleError(error, res);
  }
}
