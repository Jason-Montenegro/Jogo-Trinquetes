<script lang="ts" setup>
import type { AdminCategoryInput } from "~/data/adminCategories";

definePageMeta({
  layout: "admin",
  name: "AdminCategoriesEdit",
  middleware: "admin",
});

const route = useRoute();
const categories = useAdminCategories();
await useAsyncData("admin-categories", useAdminCategoriesLoader());
const { update } = useAdminCategoryActions();
const error = ref("");
const saving = ref(false);

const category = categories.value.find((c) => c.name === route.params.name);
const title = category?.protected
  ? `Modificar ${category.name}`
  : "Modificar categoría";

async function updateCategory(input: AdminCategoryInput) {
  error.value = "";
  saving.value = true;
  try {
    await update(category!.name, input);
    await navigateTo("/admin/categories");
  } catch (e) {
    error.value = categoryErrorMessage(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AdminCategoriesPage :title="title" :error="error" :not-found="!category">
    <AdminCategoriesForm
      :category="category"
      :saving="saving"
      @submit="updateCategory"
    />
  </AdminCategoriesPage>
</template>
