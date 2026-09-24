import withNuxt from "./.nuxt/eslint.config.mjs";

export default withNuxt({
  basePath: "app",
  files: ["**/*.{ts,js,vue}"],
  rules: {
    "@typescript-eslint/no-unused-vars": ["warn"],
  },
});
