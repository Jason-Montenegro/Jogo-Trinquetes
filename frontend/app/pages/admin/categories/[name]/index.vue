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
const title = computed(() =>
  category.value?.protected
    ? `Detalle de ${category.value.name}`
    : "Detalle de categoría",
);
</script>

<template>
  <AdminCategoriesPage :title="title" :not-found="!category">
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
      <AdminNotice v-if="category.protected">
        Esta categoría no puede eliminarse ni desactivarse.
      </AdminNotice>
      <AdminNotice v-else>
        Los precios de los productos se recalcularán al cambiar estos
        porcentajes. Los pedidos anteriores conservarán sus precios.
      </AdminNotice>
      <AdminCategoriesActions>
        <AdminButton :to="adminCategoryPath(category.name, 'edit')">
          {{ category.protected ? "Editar porcentajes" : "Editar categoría" }}
        </AdminButton>
        <AdminButton to="/admin/categories" variant="light">Volver</AdminButton>
      </AdminCategoriesActions>
    </AdminCategoriesPanel>
  </AdminCategoriesPage>
</template>
