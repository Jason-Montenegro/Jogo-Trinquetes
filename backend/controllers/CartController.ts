import { type Request, type Response } from "express";
import CartService from "../services/CartService.ts";
import CartItemData from "../dtos/CartItemData.ts";
import { handleError } from "../errors/handleError.ts";
import { InvalidCartQuantityError } from "../errors/CartErrors.ts";

// the username comes from the session, set by requireClient
const usernameOf = (res: Response): string => res.locals.user.username;

const getCart = async (req: Request, res: Response) => {
  try {
    res.status(200).json(await CartService.getCart(usernameOf(res)));
  } catch (error) {
    handleError(error, res);
  }
};

const addItem = async (req: Request, res: Response) => {
  try {
    const data = new CartItemData(req.body ?? {});
    res.status(200).json(await CartService.addItem(usernameOf(res), data));
  } catch (error) {
    handleError(error, res);
  }
};

const updateItem = async (req: Request, res: Response) => {
  try {
    if (req.body?.quantity === undefined)
      throw new InvalidCartQuantityError("Quantity is required");
    const data = new CartItemData({
      internalCode: req.params.internalCode,
      quantity: req.body.quantity,
    });
    res
      .status(200)
      .json(await CartService.updateQuantity(usernameOf(res), data));
  } catch (error) {
    handleError(error, res);
  }
};

const removeItem = async (req: Request, res: Response) => {
  try {
    const data = new CartItemData({ internalCode: req.params.internalCode });
    data.assertValid();
    res
      .status(200)
      .json(
        await CartService.removeItem(
          usernameOf(res),
          data.internalCode as string,
        ),
      );
  } catch (error) {
    handleError(error, res);
  }
};

export { getCart, addItem, updateItem, removeItem };
