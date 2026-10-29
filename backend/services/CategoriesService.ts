import CategoryRepository from "../repositories/CategoryRepository.ts";
import {
  byCategoryName,
  toAdminCategoryView,
  toPublicCategoryView,
  type AdminCategoryView,
  type CategoryRecord,
  type PublicCategoryView,
} from "../models/Category.ts";
import { UnknownCategoryError } from "../errors/CategoryErrors.ts";

const findExisting = async (name: string): Promise<CategoryRecord> => {
  const category = await CategoryRepository.findByName(
    name.normalize("NFKC").trim(),
  );
  if (!category) throw new UnknownCategoryError(name);
  return category;
};

const CategoriesService = {
  getCategories: async (): Promise<AdminCategoryView[]> => {
    const categories = await CategoryRepository.findAll();
    return categories.sort(byCategoryName).map(toAdminCategoryView);
  },

  getCategory: async (name: string): Promise<AdminCategoryView> => {
    return toAdminCategoryView(await findExisting(name));
  },

  // inactive categories are hidden from the store
  getPublicCategories: async (): Promise<PublicCategoryView[]> => {
    const categories = await CategoryRepository.findAll();
    return categories
      .filter((category) => category.active)
      .sort(byCategoryName)
      .map(toPublicCategoryView);
  },
};

export default CategoriesService;
