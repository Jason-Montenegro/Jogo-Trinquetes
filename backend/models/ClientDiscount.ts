// Frequent clients: a client becomes "frecuente" once it has made
// FREQUENT_CLIENT_ORDERS purchases (orders that were not cancelled), and from
// then on every order gets FREQUENT_CLIENT_DISCOUNT % off.

export const REGULAR_CLIENT = "regular";
export const FREQUENT_CLIENT = "frecuente";
export const FREQUENT_CLIENT_ORDERS = 4;
export const FREQUENT_CLIENT_DISCOUNT = 5; // percent

export const discountPercentageFor = (categoryName: string): number =>
  categoryName === FREQUENT_CLIENT ? FREQUENT_CLIENT_DISCOUNT : 0;

// the discount is taken off each unit and rounded to cents, so the order total
// is always the sum of the prices its lines show
export const applyDiscount = (
  unitPrice: number,
  percentage: number,
): { price: number; discount: number } => {
  // in cents, so a whole percentage gives exact halves that round up
  const cents = Math.round(unitPrice * 100);
  const discountCents = Math.round((cents * percentage) / 100);
  return {
    price: (cents - discountCents) / 100,
    discount: discountCents / 100,
  };
};
