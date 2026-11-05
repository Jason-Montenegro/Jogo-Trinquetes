export interface AdminCategory {
  name: string;
  importPercent: number;
  profitPercent: number;
  active: boolean;
  // "Sin categoría": it cannot be renamed, deactivated or deleted.
  protected: boolean;
}

// What the category form produces.
export type AdminCategoryInput = Pick<
  AdminCategory,
  "name" | "importPercent" | "profitPercent"
>;

// Shown on the list right after deactivating or deleting a category.
export type AdminCategoryNotice =
  | { kind: "deactivated"; name: string }
  | { kind: "deleted"; name: string; reassignedTo: string; reassigned: number };
