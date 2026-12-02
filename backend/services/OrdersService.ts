import OrderRepository from "../repositories/OrdersRepository.ts";
import AdminOrderViewRepository from "../repositories/AdminOrderViewRepository.ts";
import AdminOrderUpdateData, {
  type OrderStatusName,
} from "../dtos/AdminOrderUpdateData.ts";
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

  // the admin screens: customer, delivery and product names
  getAdminPage: async (query: OrdersPageQuery) => {
    query.assertValid();
    const { items, total } = await AdminOrderViewRepository.findPage(
      query.page,
      query.pageSize,
    );
    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.ceil(total / query.pageSize),
    };
  },

  updateAdminOrder: async (
    trackingNumber: string,
    data: AdminOrderUpdateData,
    actor: string,
  ) => {
    data.assertValid();
    await AdminOrderViewRepository.update(
      trackingNumber,
      {
        status: data.status as OrderStatusName,
        deliveryDate: data.deliveryDate ?? null,
        items: data.items,
      },
      actor,
    );
    return OrdersService.getAdminView(trackingNumber);
  },

  getAdminView: async (trackingNumber: string) => {
    const order = await AdminOrderViewRepository.findOne(trackingNumber);
    if (!order) throw new UnknownOrderError(trackingNumber);
    return order;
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
