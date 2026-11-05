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
import {
  registerCategoryGenerator,
  removeCategoryGenerator,
  renameCategoryGenerator,
} from "../models/ProductCodeGenerator.ts";
import {
  CreateCategoryData,
  UpdateCategoryData,
} from "../dtos/CategoryData.ts";
import {
  CategoryAlreadyExistsError,
  CategoryHasProductsError,
  UnknownCategoryError,
} from "../errors/CategoryErrors.ts";

const findExisting = async (name: string): Promise<CategoryRecord> => {
  const category = await CategoryRepository.findByName(
    name.normalize("NFKC").trim(),
  );
  if (!category) throw new UnknownCategoryError(name);
  return category;
};

const adminView = async (name: string): Promise<AdminCategoryView> =>
  toAdminCategoryView(
    await findExisting(name),
    await CategoryRepository.countProductsOf(name),
  );

const CategoriesService = {
  getCategories: async (): Promise<AdminCategoryView[]> => {
    const [categories, products] = await Promise.all([
      CategoryRepository.findAll(),
      CategoryRepository.countProducts(),
    ]);
    return categories
      .sort(byCategoryName)
      .map((category) =>
        toAdminCategoryView(category, products.get(category.name) ?? 0),
      );
  },

  getCategory: async (name: string): Promise<AdminCategoryView> => {
    const category = await findExisting(name);
    return adminView(category.name);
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
    return adminView(categoryData.name);
  },

  // products follow the category to its new name and take its percentages,
  // so their prices are recalculated; orders keep the price they were placed with
  updateCategory: async (
    categoryData: UpdateCategoryData,
  ): Promise<AdminCategoryView> => {
    categoryData.assertValid();
    const category = await findExisting(categoryData.currentName);
    const name = categoryData.name ?? category.name;
    if (name !== category.name) {
      const categories = await CategoryRepository.findAll();
      if (
        categories.some(
          (other) =>
            other.name !== category.name &&
            isSameCategoryName(other.name, name),
        )
      )
        throw new CategoryAlreadyExistsError(name);
    }
    await CategoryRepository.update(category.name, {
      name,
      importationCost: categoryData.importationCost ?? category.importationCost,
      profitMargin: categoryData.profitMargin ?? category.profitMargin,
    });
    renameCategoryGenerator(category.name, name);
    return adminView(name);
  },

  // hides the products of the category from the store without touching
  // their own active state, so reactivating it brings back the same ones
  deactivateCategory: async (name: string): Promise<AdminCategoryView> => {
    const category = await findExisting(name);
    await CategoryRepository.setActive(category.name, false);
    return adminView(category.name);
  },

  activateCategory: async (name: string): Promise<AdminCategoryView> => {
    const category = await findExisting(name);
    await CategoryRepository.setActive(category.name, true);
    return adminView(category.name);
  },

  // every product needs a category, so only a category without products
  // (active or not) can be deleted; the others can be deactivated instead
  deleteCategory: async (name: string): Promise<{ name: string }> => {
    const category = await findExisting(name);
    const products = await CategoryRepository.countProductsOf(category.name);
    if (products > 0)
      throw new CategoryHasProductsError(category.name, products);
    await CategoryRepository.delete(category.name);
    removeCategoryGenerator(category.name);
    return { name: category.name };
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
