export const VAT_RATE = 0.13;
export const USD_TO_CRC = 460;

export interface ProductPricingInput {
  cost: number;
  importPercent: number;
  profitPercent: number;
}

export interface ProductPricing {
  importCost: number;
  totalCost: number;
  priceWithoutVat: number;
  priceWithVat: number;
  priceColones: number;
}

const roundCents = (value: number) => Math.round(value * 100) / 100;

const floorCents = (value: number) => Math.floor(value * 100 + 1e-6) / 100;

export function calculateProductPricing({
  cost,
  importPercent,
  profitPercent,
}: ProductPricingInput): ProductPricing {
  const importCost = roundCents(cost * (importPercent / 100));
  const totalCost = roundCents(cost + importCost);
  const priceWithoutVat = roundCents(totalCost * (1 + profitPercent / 100));
  const priceWithVat = floorCents(priceWithoutVat * (1 + VAT_RATE));
  const priceColones = roundCents(priceWithVat * USD_TO_CRC);
  return { importCost, totalCost, priceWithoutVat, priceWithVat, priceColones };
}

/** Parses user input like "12.50" or "12,50". Returns NaN when invalid. */
export function parseDecimal(text: string): number {
  const normalized = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN;
}

export const formatUsd = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;

export const formatColones = (value: number) =>
  `₡${value.toLocaleString("es-CR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
