import { type Request, type Response } from "express";
import CheckoutService from "../services/CheckoutService.ts";
import CheckoutData from "../dtos/CheckoutData.ts";
import { handleError } from "../errors/handleError.ts";

const usernameOf = (res: Response): string => res.locals.user.username;

const getLocations = async (req: Request, res: Response) => {
  try {
    res.status(200).json(await CheckoutService.getLocations());
  } catch (error) {
    handleError(error, res);
  }
};

const getDiscount = async (req: Request, res: Response) => {
  try {
    res.status(200).json(await CheckoutService.getDiscount(usernameOf(res)));
  } catch (error) {
    handleError(error, res);
  }
};

const placeOrder = async (req: Request, res: Response) => {
  try {
    const data = new CheckoutData(req.body ?? {});
    res
      .status(201)
      .json(await CheckoutService.placeOrder(usernameOf(res), data));
  } catch (error) {
    handleError(error, res);
  }
};

const getOrder = async (req: Request, res: Response) => {
  try {
    res
      .status(200)
      .json(
        await CheckoutService.getOrder(
          usernameOf(res),
          String(req.params.trackingNumber),
        ),
      );
  } catch (error) {
    handleError(error, res);
  }
};

const cancelOrder = async (req: Request, res: Response) => {
  try {
    res
      .status(200)
      .json(
        await CheckoutService.cancelOrder(
          usernameOf(res),
          String(req.params.trackingNumber),
        ),
      );
  } catch (error) {
    handleError(error, res);
  }
};

const listOrders = async (req: Request, res: Response) => {
  try {
    res.status(200).json(await CheckoutService.listOrders(usernameOf(res)));
  } catch (error) {
    handleError(error, res);
  }
};

export {
  cancelOrder,
  getDiscount,
  getLocations,
  placeOrder,
  listOrders,
  getOrder,
};
