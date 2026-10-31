// a category as stored
export type CategoryRecord = {
  name: string;
  abbreviation: string; // prefix of generated internal codes, e.g. "LEG" -> "LEG-012"
  importationCost: number; // percentage of the item cost, used by every product of the category
  profitMargin: number; // percentage, used by every product of the category
  active: boolean;
};

export type CategoryPercentages = Pick<
  CategoryRecord,
  "importationCost" | "profitMargin"
>;

export type AdminCategoryView = CategoryRecord & {
  protected: boolean;
};

export type PublicCategoryView = Pick<CategoryRecord, "name" | "abbreviation">;

export type DeletedCategory = {
  name: string;
  reassignedTo: string;
  reassignedProducts: number;
};

// products of a deleted category move here, so it can never be renamed,
// deactivated or deleted; only its percentages change
export const UNCATEGORIZED = "Sin categoría";

export const isProtectedCategory = (name: string) => name === UNCATEGORIZED;

// names that only differ in case or accents count as the same category
export const isSameCategoryName = (a: string, b: string) =>
  a.localeCompare(b, "es", { sensitivity: "base" }) === 0;

// first three letters or digits of the name, uppercase and without accents
// ("Juegos de mesa" -> "JUE"), followed by a number when it is taken ("JUE2")
export function generateAbbreviation(name: string, taken: Set<string>) {
  const base =
    name
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 3) || "CAT";
  let abbreviation = base;
  for (let number = 2; taken.has(abbreviation); number++)
    abbreviation = `${base}${number}`;
  return abbreviation;
}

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
