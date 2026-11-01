<script lang="ts" setup>
definePageMeta({
  layout: "admin",
  name: "AdminCategories",
  middleware: "admin",
});

const categories = useAdminCategories();
await useAsyncData("admin-categories", useAdminCategoriesLoader());
const { reactivate } = useAdminCategoryActions();
const error = ref("");

async function onReactivate(name: string) {
  error.value = "";
  try {
    await reactivate(name);
  } catch (e) {
    error.value = categoryErrorMessage(e);
  }
}
</script>

<template>
  <AdminCategoriesPage title="Categorías">
    <p class="admin-categories__subtitle">
      Administra los porcentajes que determinan los precios de tus productos.
    </p>
    <AdminButton to="/admin/categories/new" class="admin-categories__add">
      ＋ Agregar categoría
    </AdminButton>
    <p v-if="error" class="admin-categories__error" role="alert">
      {{ error }}
    </p>
    <ul class="admin-categories__list">
      <li v-for="category in categories" :key="category.name">
        <AdminCategoriesCard
          :category="category"
          @reactivate="onReactivate(category.name)"
        />
      </li>
    </ul>
  </AdminCategoriesPage>
</template>

<style scoped>
.admin-categories__subtitle {
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.admin-categories__add {
  width: 240px;
}

.admin-categories__error {
  font-size: 14px;
  line-height: 1.4;
  color: var(--color-danger);
}

.admin-categories__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

@media (max-width: 768px) {
  .admin-categories__add {
    width: 100%;
  }
}
</style>
