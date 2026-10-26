import ProductCodeRepository from "../repositories/ProductCodeRepository.ts";
import CategoryRepository from "../repositories/CategoryRepository.ts";

// create the generators for each category
// maps category name to the prefix used in the internal code
const internalCodeGenerator: Map<string, () => string> = new Map();

// fetch all categories from the database and register a generator for each one
export const initializeGenerators = async () => {
  const categories = await CategoryRepository.findAll();
  for (const category of categories) {
    const initial =
      (await ProductCodeRepository.findLastNumber(category.abbreviation)) + 1;
    const generator = productCodeGenerator(category.abbreviation, initial);
    internalCodeGenerator.set(
      category.name,
      () => generator.next().value as string,
    );
  }
};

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

export function addCategoryGenerator(category: string, abbreviation: string) {
  if (internalCodeGenerator.has(category)) return; // generator already exists for this category
  const generator = productCodeGenerator(abbreviation);
  internalCodeGenerator.set(category, () => generator.next().value as string);
}

export default internalCodeGenerator;
