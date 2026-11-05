<script lang="ts" setup>
definePageMeta({
  layout: "admin",
  name: "AdminCategoryDetail",
  middleware: "admin",
});

const route = useRoute();
const categories = useAdminCategories();
await useAsyncData("admin-categories", useAdminCategoriesLoader());

const category = computed(() =>
  categories.value.find((c) => c.name === route.params.name),
);
</script>

<template>
  <AdminCategoriesPage title="Detalle de categoría" :not-found="!category">
    <AdminCategoriesPanel v-if="category">
      <AdminFormReadonlyField label="Nombre" :value="category.name" />
      <AdminFormReadonlyField
        label="Importación (%)"
        :value="String(category.importPercent)"
      />
      <AdminFormReadonlyField
        label="Ganancia sobre el costo (%)"
        :value="String(category.profitPercent)"
      />
      <AdminNotice>
        Los precios de los productos se recalcularán al cambiar estos
        porcentajes. Los pedidos anteriores conservarán sus precios.
      </AdminNotice>
      <AdminCategoriesActions>
        <AdminButton :to="adminCategoryPath(category.name, 'edit')">
          Editar categoría
        </AdminButton>
        <AdminButton to="/admin/categories" variant="light">Volver</AdminButton>
      </AdminCategoriesActions>
    </AdminCategoriesPanel>
  </AdminCategoriesPage>
</template>
