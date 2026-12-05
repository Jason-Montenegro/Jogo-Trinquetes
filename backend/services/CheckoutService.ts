import CartService from "./CartService.ts";
import CheckoutRepository, {
  type DeliveryAddress,
} from "../repositories/CheckoutRepository.ts";
import LocationRepository from "../repositories/LocationRepository.ts";
import ProductRepository from "../repositories/ProductRepository.ts";
import CheckoutData from "../dtos/CheckoutData.ts";
import { toPublicProductView } from "../models/Product.ts";
import { EmptyCartError } from "../errors/CheckoutErrors.ts";
import { ProductUnavailableError } from "../errors/CartErrors.ts";
import { UnknownOrderError } from "../errors/OrderErrors.ts";
import UserRepository from "../repositories/UserRepository.ts";
import {
  FREQUENT_CLIENT_ORDERS,
  discountPercentageFor,
} from "../models/ClientDiscount.ts";

const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const CheckoutService = {
  getLocations: async () => LocationRepository.findAll(),

  // the discount the next order gets, shown before the client pays; the order
  // itself reads the category again when it is placed
  getDiscount: async (username: string) => {
    const client = await UserRepository.findClientByUsername(username);
    const categoryName = client?.categoryName ?? "regular";
    return {
      categoryName,
      discountPercentage: discountPercentageFor(categoryName),
      frequentClientOrders: FREQUENT_CLIENT_ORDERS,
    };
  },

  // the order uses the items the cart shows; prices, costs and stock are read
  // again under lock when the order is written
  placeOrder: async (
    username: string,
    data: CheckoutData,
  ): Promise<{ trackingNumber: string }> => {
    data.assertValid();
    const cart = await CartService.getCart(username);
    if (cart.items.length === 0) throw new EmptyCartError();

    const unavailable = cart.items.find((item) => !item.available);
    if (unavailable)
      throw new ProductUnavailableError(unavailable.internalCode);

    const address: DeliveryAddress = {
      canton: data.canton as string,
      district: data.district as string,
      details: data.details as string,
    };
    const trackingNumber = await CheckoutRepository.createOrder(
      username,
      address,
      cart.items.map((item) => ({
        internalCode: item.internalCode,
        quantity: item.quantity,
      })),
    );
    return { trackingNumber };
  },

  listOrders: async (username: string) =>
    CheckoutRepository.findClientOrders(username),

  cancelOrder: async (username: string, trackingNumber: string) => {
    await CheckoutRepository.cancelClientOrder(username, trackingNumber);
    return CheckoutService.getOrder(username, trackingNumber);
  },

  getOrder: async (username: string, trackingNumber: string) => {
    const stored = await CheckoutRepository.findClientOrder(
      username,
      trackingNumber,
    );
    if (!stored) throw new UnknownOrderError(trackingNumber);

    const items = await Promise.all(
      stored.lines.map(async (line) => {
        // the line keeps the name it was sold as; only the image of a live product
        // is looked up, since a deleted product's code may belong to a newer one
        const product = line.archived
          ? null
          : await ProductRepository.findById(line.internalCode);
        const view = product ? toPublicProductView(product) : null;
        return {
          internalCode: line.internalCode,
          name: line.name,
          image: line.archived?.image ?? view?.primaryImage?.url ?? null,
          productDeleted: line.archived !== null,
          quantity: line.quantity,
          unitPrice: line.unitPrice, // after the discount
          listUnitPrice: roundCents(line.unitPrice + line.unitDiscount),
          subtotal: roundCents(line.unitPrice * line.quantity),
          discount: roundCents(line.unitDiscount * line.quantity),
          backorder: line.backorder,
        };
      }),
    );

    const total = roundCents(
      items.reduce((sum, item) => sum + item.subtotal, 0),
    );
    const discount = roundCents(
      items.reduce((sum, item) => sum + item.discount, 0),
    );
    return {
      trackingNumber: stored.trackingNumber,
      status: stored.status,
      orderDate: stored.orderDate,
      paymentMethod: stored.paymentMethod,
      delivery: stored.delivery,
      items,
      subtotal: roundCents(total + discount), // before the discount
      discountPercentage: stored.discountPercentage,
      discount,
      total,
      taxIncluded: roundCents((total * 13) / 113), // IVA 13 % is included in the price
    };
  },
};

export default CheckoutService;
