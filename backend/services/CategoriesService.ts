import CategoryData from "../dtos/CategoryData.ts";
import CategoryRepository, {
  type CategoryDeactivation,
} from "../repositories/CategoryRepository.ts";
import { UnknownCategoryError } from "../errors/ProductQueryErrors.ts";

const CategoriesService = {
  deactivateCategory: async (
    data: CategoryData,
  ): Promise<CategoryDeactivation> => {
    data.assertValid();
    const result = await CategoryRepository.deactivate(data.name);
    if (!result) throw new UnknownCategoryError(data.name);
    return result;
  },
};

export default CategoriesService;
