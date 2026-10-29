import CategoryRepository from "../repositories/CategoryRepository.ts";
import {
  byCategoryName,
  generateAbbreviation,
  isSameCategoryName,
  toAdminCategoryView,
  toPublicCategoryView,
  type AdminCategoryView,
  type CategoryRecord,
  type PublicCategoryView,
} from "../models/Category.ts";
import { registerCategoryGenerator } from "../models/ProductCodeGenerator.ts";
import { CreateCategoryData } from "../dtos/CategoryData.ts";
import {
  CategoryAlreadyExistsError,
  UnknownCategoryError,
} from "../errors/CategoryErrors.ts";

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

  // the abbreviation is generated from the name and never changes, so the
  // codes of its products keep their prefix
  createCategory: async (
    categoryData: CreateCategoryData,
  ): Promise<AdminCategoryView> => {
    categoryData.assertValid();
    const categories = await CategoryRepository.findAll();
    if (
      categories.some(({ name }) => isSameCategoryName(name, categoryData.name))
    )
      throw new CategoryAlreadyExistsError(categoryData.name);
    const abbreviation = generateAbbreviation(
      categoryData.name,
      new Set(categories.map((category) => category.abbreviation)),
    );
    await CategoryRepository.create({
      name: categoryData.name,
      abbreviation,
      importationCost: categoryData.importationCost,
      profitMargin: categoryData.profitMargin,
    });
    await registerCategoryGenerator(categoryData.name, abbreviation);
    return toAdminCategoryView(await findExisting(categoryData.name));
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
