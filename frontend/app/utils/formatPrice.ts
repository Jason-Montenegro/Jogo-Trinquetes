/** Give format to price */
export function formatPrice(amount: number): string {
  const [whole = "0", cents = "00"] = amount.toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `₡${grouped},${cents}`;
}
