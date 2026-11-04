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
