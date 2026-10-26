import { type Request, type Response } from "express";
import OrdersService from "../services/OrdersService.ts";
import { handleError } from "../errors/handleError.ts";
import OrderQuery from "../dtos/OrderQuery.ts";

const getClientOrders = async (req: Request, res: Response) => {
  try {
    const query = new OrderQuery(req.params);
    query.assertValid();
    const orders = await OrdersService.getClientOrders(
      query.clientUsername as string,
    );
    res.status(200).json(orders);
  } catch (error) {
    handleError(error, res);
  }
};

const getProductOrders = async (req: Request, res: Response) => {
  try {
    const query = new OrderQuery(req.params);
    query.assertValid();
    const orders = await OrdersService.getProductOrders(
      query.productInternalCode as string,
    );
    res.status(200).json(orders);
  } catch (error) {
    handleError(error, res);
  }
};

const getOrderByTrackingNumber = async (req: Request, res: Response) => {
  try {
    const query = new OrderQuery(req.params);
    query.assertValid();
    const order = await OrdersService.getOrderByTrackingNumber(
      query.trackingNumber as string,
    );
    res.status(200).json(order);
  } catch (error) {
    handleError(error, res);
  }
};

export { getClientOrders, getProductOrders, getOrderByTrackingNumber };
