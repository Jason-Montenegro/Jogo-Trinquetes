// a category as stored
export type CategoryRecord = {
  name: string;
  abbreviation: string; // prefix of generated internal codes, e.g. "LEG" -> "LEG-012"
  importationCost: number; // percentage of the item cost, used by every product of the category
  profitMargin: number; // percentage, used by every product of the category
  active: boolean;
};

export type AdminCategoryView = CategoryRecord & {
  protected: boolean;
};

export type PublicCategoryView = Pick<CategoryRecord, "name" | "abbreviation">;

// products of a deleted category move here, so it can never be renamed,
// deactivated or deleted; only its percentages change
export const UNCATEGORIZED = "Sin categoría";

export const isProtectedCategory = (name: string) => name === UNCATEGORIZED;

// alphabetical, with the protected category at the end
export const byCategoryName = (a: CategoryRecord, b: CategoryRecord) =>
  Number(isProtectedCategory(a.name)) - Number(isProtectedCategory(b.name)) ||
  a.name.localeCompare(b.name, "es");

export function toAdminCategoryView(record: CategoryRecord): AdminCategoryView {
  return { ...record, protected: isProtectedCategory(record.name) };
}

export function toPublicCategoryView(
  record: CategoryRecord,
): PublicCategoryView {
  return { name: record.name, abbreviation: record.abbreviation };
}
