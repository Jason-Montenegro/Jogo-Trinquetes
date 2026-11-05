import OrderRepository from "../repositories/OrdersRepository.ts";
import { type Order } from "../models/Order.ts";
import { UnknownOrderError } from "../errors/OrderErrors.ts";
import OrdersPageQuery from "../dtos/OrdersPageQuery.ts";
import { type Page } from "../models/Product.ts";

const OrdersService = {
  getPage: async (query: OrdersPageQuery): Promise<Page<Order>> => {
    query.assertValid();
    const { items, total } = await OrderRepository.findPage(query);
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  },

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
