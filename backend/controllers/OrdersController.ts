import { type Request, type Response } from "express";
import OrdersService from "../services/OrdersService.ts";
import { handleError } from "../errors/handleError.ts";
import OrderQuery from "../dtos/OrderQuery.ts";
import OrdersPageQuery from "../dtos/OrdersPageQuery.ts";
import AdminOrderUpdateData from "../dtos/AdminOrderUpdateData.ts";

const getOrders = async (req: Request, res: Response) => {
  try {
    const query = new OrdersPageQuery(req.query);
    const page = await OrdersService.getPage(query);
    res.status(200).json(page);
  } catch (error) {
    handleError(error, res);
  }
};

const getAdminOrders = async (req: Request, res: Response) => {
  try {
    const query = new OrdersPageQuery(req.query);
    res.status(200).json(await OrdersService.getAdminPage(query));
  } catch (error) {
    handleError(error, res);
  }
};

const getAdminOrder = async (req: Request, res: Response) => {
  try {
    const trackingNumber = String(req.params.trackingNumber);
    res.status(200).json(await OrdersService.getAdminView(trackingNumber));
  } catch (error) {
    handleError(error, res);
  }
};

const updateAdminOrder = async (req: Request, res: Response) => {
  try {
    const data = new AdminOrderUpdateData(req.body ?? {});
    const trackingNumber = String(req.params.trackingNumber);
    res
      .status(200)
      .json(
        await OrdersService.updateAdminOrder(
          trackingNumber,
          data,
          res.locals.user.username,
        ),
      );
  } catch (error) {
    handleError(error, res);
  }
};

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

export {
  updateAdminOrder,
  getAdminOrders,
  getAdminOrder,
  getOrders,
  getClientOrders,
  getProductOrders,
  getOrderByTrackingNumber,
};
