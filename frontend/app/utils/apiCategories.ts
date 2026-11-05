import type { AdminCategory, AdminCategoryInput } from "~/data/adminCategories";

// What the backend sends for a category in the admin (AdminCategoryView).
export interface ApiCategory {
  name: string;
  abbreviation: string;
  importationCost: number;
  profitMargin: number;
  active: boolean;
  protected: boolean;
}

// What the store gets: active categories only.
export interface ApiPublicCategory {
  name: string;
  abbreviation: string;
}

// What the backend answers after deleting a category.
export interface ApiDeletedCategory {
  name: string;
  reassignedTo: string;
  reassignedProducts: number;
}

export function fromApiCategory(api: ApiCategory): AdminCategory {
  return {
    name: api.name,
    importPercent: api.importationCost,
    profitPercent: api.profitMargin,
    active: api.active,
    protected: api.protected,
  };
}

export function toApiCategoryBody(input: AdminCategoryInput) {
  return {
    name: input.name,
    importationCost: input.importPercent,
    profitMargin: input.profitPercent,
  };
}
