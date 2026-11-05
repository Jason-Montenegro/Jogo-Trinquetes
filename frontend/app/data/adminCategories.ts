export interface AdminCategory {
  name: string;
  importPercent: number;
  profitPercent: number;
  active: boolean;
  // Active or not. Only a category without products can be deleted.
  products: number;
}

// What the category form produces.
export type AdminCategoryInput = Pick<
  AdminCategory,
  "name" | "importPercent" | "profitPercent"
>;

// Shown on the list right after deactivating or deleting a category.
export type AdminCategoryNotice =
  { kind: "deactivated"; name: string } | { kind: "deleted"; name: string };
