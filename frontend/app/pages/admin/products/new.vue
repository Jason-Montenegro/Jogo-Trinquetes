<script lang="ts" setup>
import type { AdminProductInput } from "~/data/adminProducts";

definePageMeta({
  layout: "admin",
  name: "AdminProductsNew",
  middleware: "admin",
});

// The form checks SKU uniqueness against the products and lists the categories.
await Promise.all([
  useAsyncData("admin-products", useAdminProductsLoader()),
  useAsyncData("admin-categories", useAdminCategoriesLoader()),
]);
const { create } = useAdminProductActions();
const error = ref("");

async function createProduct(
  input: AdminProductInput,
  files: Map<string, File>,
) {
  error.value = "";
  try {
    await create(input, files);
    await navigateTo("/admin/products");
  } catch (e) {
    error.value = apiErrorMessage(e);
  }
}
</script>

<template>
  <div>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    <AdminProductsForm @submit="createProduct" />
  </div>
</template>

<style scoped>
.form-error {
  margin: var(--space-4) 44px 0;
  color: var(--color-error, #b00020);
}
</style>
