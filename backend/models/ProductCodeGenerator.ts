import ProductCodeRepository from "../repositories/ProductCodeRepository.ts";
import CategoryRepository from "../repositories/CategoryRepository.ts";

// create the generators for each category
// maps category name to the prefix used in the internal code
const internalCodeGenerator: Map<string, () => string> = new Map();

// registers the generator of a category, continuing after the last code
// already used with its abbreviation
export const registerCategoryGenerator = async (
  category: string,
  abbreviation: string,
) => {
  const initial =
    (await ProductCodeRepository.findLastNumber(abbreviation)) + 1;
  const generator = productCodeGenerator(abbreviation, initial);
  internalCodeGenerator.set(category, () => generator.next().value as string);
};

// fetch all categories from the database and register a generator for each one
export const initializeGenerators = async () => {
  const categories = await CategoryRepository.findAll();
  for (const category of categories)
    await registerCategoryGenerator(category.name, category.abbreviation);
};

// the generator keeps counting under the new name
export function renameCategoryGenerator(from: string, to: string) {
  const generate = internalCodeGenerator.get(from);
  if (!generate) return;
  internalCodeGenerator.delete(from);
  internalCodeGenerator.set(to, generate);
}

export function removeCategoryGenerator(category: string) {
  internalCodeGenerator.delete(category);
}

function* productCodeGenerator(
  categoryAbbreviation: string,
  initial: number = 1,
) {
  let counter = initial < 1 ? 0 : initial;

  while (true) {
    yield `${categoryAbbreviation}-${counter.toString().padStart(3, "0")}`;
    counter++;
  }
}

export default internalCodeGenerator;
