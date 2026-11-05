<script lang="ts" setup>
import type { AdminCategoryInput } from "~/data/adminCategories";

definePageMeta({
  layout: "admin",
  name: "AdminCategoriesNew",
  middleware: "admin",
});

// The form checks the name against the other categories.
await useAsyncData("admin-categories", useAdminCategoriesLoader());
const { create } = useAdminCategoryActions();
const error = ref("");
const saving = ref(false);

async function createCategory(input: AdminCategoryInput) {
  error.value = "";
  saving.value = true;
  try {
    await create(input);
    await navigateTo("/admin/categories");
  } catch (e) {
    error.value = categoryErrorMessage(e);
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AdminCategoriesPage title="Agregar categoría" :error="error">
    <AdminCategoriesForm :saving="saving" @submit="createCategory" />
  </AdminCategoriesPage>
</template>
