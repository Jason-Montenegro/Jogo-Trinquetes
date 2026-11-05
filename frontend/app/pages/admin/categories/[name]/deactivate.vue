<script lang="ts" setup>
definePageMeta({
  layout: "admin",
  name: "AdminCategoriesDeactivate",
  middleware: "admin",
});

const route = useRoute();
const categories = useAdminCategories();
await useAsyncData("admin-categories", useAdminCategoriesLoader());
const { deactivate } = useAdminCategoryActions();
const notice = useAdminCategoryNotice();
const error = ref("");
const pending = ref(false);

const category = categories.value.find((c) => c.name === route.params.name);

async function confirm() {
  error.value = "";
  pending.value = true;
  try {
    await deactivate(category!.name);
    notice.value = { kind: "deactivated", name: category!.name };
    await navigateTo("/admin/categories");
  } catch (e) {
    error.value = categoryErrorMessage(e);
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <AdminCategoriesPage
    title="Desactivar categoría"
    :error="error"
    :not-found="!category"
  >
    <template v-if="category?.protected">
      <AdminNotice>
        Esta categoría no puede eliminarse ni desactivarse.
      </AdminNotice>
      <AdminButton
        to="/admin/categories"
        variant="light"
        class="category-protected__back"
      >
        Volver
      </AdminButton>
    </template>
    <AdminCategoriesConfirm
      v-else-if="category"
      :name="category.name"
      confirm-label="Desactivar categoría"
      :pending="pending"
      @confirm="confirm"
    >
      Los productos de {{ category.name }} dejarán de aparecer en el catálogo.
      No se eliminarán ni cambiará su estado individual.
    </AdminCategoriesConfirm>
  </AdminCategoriesPage>
</template>

<style scoped>
.category-protected__back {
  width: 300px;
}

@media (max-width: 768px) {
  .category-protected__back {
    width: 100%;
  }
}
</style>
