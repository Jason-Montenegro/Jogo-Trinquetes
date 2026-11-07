import { EMPTY_CART, type ApiCart } from "~/utils/apiCart";

// The cart of the logged-in client, shared by the header counter and the cart page.
export function useCart() {
  const api = useApi();
  const cart = useState<ApiCart>("cart", () => EMPTY_CART);

  // guests and admins have no cart, so a failed read just means an empty one
  const fetchCart = async () => {
    try {
      cart.value = await api<ApiCart>("/cart");
    } catch {
      cart.value = EMPTY_CART;
    }
    return cart.value;
  };

  const applyChange = async (request: Promise<ApiCart>) => {
    cart.value = await request;
    return cart.value;
  };

  const addItem = (internalCode: string, quantity = 1) =>
    applyChange(
      api<ApiCart>("/cart/items", {
        method: "POST",
        body: { internalCode, quantity },
      }),
    );

  const updateQuantity = (internalCode: string, quantity: number) =>
    applyChange(
      api<ApiCart>(`/cart/items/${encodeURIComponent(internalCode)}`, {
        method: "PATCH",
        body: { quantity },
      }),
    );

  const removeItem = (internalCode: string) =>
    applyChange(
      api<ApiCart>(`/cart/items/${encodeURIComponent(internalCode)}`, {
        method: "DELETE",
      }),
    );

  return { cart, fetchCart, addItem, updateQuantity, removeItem };
}
