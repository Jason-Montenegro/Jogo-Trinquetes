<script lang="ts" setup>
definePageMeta({
  layout: "admin",
  name: "AdminCategoriesDelete",
  middleware: "admin",
});

const route = useRoute();
const categories = useAdminCategories();
await useAsyncData("admin-categories", useAdminCategoriesLoader());
const { remove } = useAdminCategoryActions();
const notice = useAdminCategoryNotice();
const error = ref("");
const pending = ref(false);

const category = categories.value.find((c) => c.name === route.params.name);
const products = computed(() =>
  category?.products === 1 ? "1 producto" : `${category?.products} productos`,
);

async function confirm() {
  error.value = "";
  pending.value = true;
  try {
    await remove(category!.name);
    notice.value = { kind: "deleted", name: category!.name };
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
    title="Eliminar categoría"
    :error="error"
    :not-found="!category"
  >
    <!-- Every product needs a category, so the products go first. -->
    <AdminCategoriesPanel v-if="category && category.products > 0" narrow>
      <h3 class="category-delete__name">{{ category.name }}</h3>
      <p class="category-delete__description">
        No se puede eliminar porque tiene {{ products }}. Asigna otra categoría
        a cada uno antes de eliminarla.
      </p>
      <AdminNotice v-if="category.active">
        Si solo quieres ocultar sus productos del catálogo,
        <NuxtLink
          :to="adminCategoryPath(category.name, 'deactivate')"
          class="category-delete__link"
        >
          desactiva la categoría</NuxtLink
        >.
      </AdminNotice>
      <AdminCategoriesActions>
        <AdminButton
          :to="{ path: '/admin/products', query: { categoria: category.name } }"
        >
          Ver productos
        </AdminButton>
        <AdminButton to="/admin/categories" variant="light">Volver</AdminButton>
      </AdminCategoriesActions>
    </AdminCategoriesPanel>
    <AdminCategoriesConfirm
      v-else-if="category"
      :name="category.name"
      confirm-label="Eliminar categoría"
      :pending="pending"
      @confirm="confirm"
    >
      {{ category.name }} no tiene productos. Esta acción no se puede deshacer.
    </AdminCategoriesConfirm>
  </AdminCategoriesPage>
</template>

<style scoped>
.category-delete__name {
  font-size: 23px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  color: var(--jogo-text);
  overflow-wrap: anywhere;
}

.category-delete__description {
  line-height: 1.4;
  color: var(--jogo-text);
}

.category-delete__link {
  color: inherit;
  font-weight: var(--font-weight-semibold);
  text-decoration: underline;
}
</style>
