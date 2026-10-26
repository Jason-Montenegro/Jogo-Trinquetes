import OrderRepository from "../repositories/OrdersRepository.ts";
import { type Order } from "../models/Order.ts";
import { UnknownOrderError } from "../errors/OrderErrors.ts";

const OrdersService = {
  getClientOrders: async (clientUsername: string): Promise<Order[]> => {
    return await OrderRepository.findAllOrdersByClient(clientUsername);
  },

  getProductOrders: async (productInternalCode: string): Promise<Order[]> => {
    return await OrderRepository.findAllOrdersByProduct(productInternalCode);
  },

  getOrderByTrackingNumber: async (trackingNumber: string): Promise<Order> => {
    const order =
      await OrderRepository.findOrderByTrackingNumber(trackingNumber);
    if (!order) throw new UnknownOrderError(trackingNumber);
    return order;
  },
};

export default OrdersService;
