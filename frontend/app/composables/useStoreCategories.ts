export interface StoreCategory {
  name: string;
  slug: string;
}

// Active categories for the store filters and navigation. The key shares one
// request between the header menu, the footer and the catalog; await it where
// the page needs the list before rendering.
export function useStoreCategories() {
  return useFetch("/api/v1/products/categories", {
    key: "store-categories",
    default: (): StoreCategory[] => [],
    transform: (categories: ApiPublicCategory[]): StoreCategory[] =>
      categories.map(({ name }) => ({ name, slug: categorySlug(name) })),
  });
}
