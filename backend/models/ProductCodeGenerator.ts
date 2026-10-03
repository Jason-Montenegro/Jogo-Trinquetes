import ProductCodeRepository from "../repositories/ProductCodeRepository.ts";

// categories are hardcoded for now
const categoryToPrefixMap: Record<string, string> = {
  "Video Juegos": "VJS",
  Legos: "LEG",
  "Trading Cards": "TRC",
};

export type AllowedProductCategory = "Video Juegos" | "Legos" | "Trading Cards";

function* productCodeGenerator(
  category: AllowedProductCategory,
  initial: number = 1,
) {
  let counter = initial < 1 ? 0 : initial;

  while (true) {
    yield `${categoryToPrefixMap[category]}-${counter.toString().padStart(3, "0")}`;
    counter++;
  }
}

// next number to use for the category, so counters survive restarts
const getInitialCode = async (
  category: AllowedProductCategory,
): Promise<number> =>
  (await ProductCodeRepository.findLastNumber(categoryToPrefixMap[category]!)) +
  1;

// create the generators for each category
const internalCodeGenerator: Map<AllowedProductCategory, () => string> =
  new Map();

const registerGenerator = (
  category: AllowedProductCategory,
  initial: number,
) => {
  const generator = productCodeGenerator(category, initial);
  internalCodeGenerator.set(category, () => generator.next().value as string);
};

// register every category synchronously so get()/has() work right away, then
// replace each generator with one that starts after the codes already in the db
// this could lead to a duplicate code due to a race condition
const categories = Object.keys(categoryToPrefixMap) as AllowedProductCategory[];
for (const category of categories) registerGenerator(category, 1);

// resolves once the generators start after the codes already in the db; the
// server awaits it before listening so no request can use a counter from 1
export const codeGeneratorsReady: Promise<void> = (async () => {
  for (const category of categories) {
    registerGenerator(category, await getInitialCode(category));
  }
})().catch((error) => {
  console.error("Could not initialise product code generators:", error);
});

export default internalCodeGenerator;
