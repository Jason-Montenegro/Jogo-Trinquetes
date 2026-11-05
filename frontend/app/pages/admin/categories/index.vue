<script lang="ts" setup>
definePageMeta({
  layout: "admin",
  name: "AdminCategories",
  middleware: "admin",
});

const categories = useAdminCategories();
await useAsyncData("admin-categories", useAdminCategoriesLoader());
const { reactivate } = useAdminCategoryActions();
const notice = useAdminCategoryNotice();
const error = ref("");

// The notice belongs to the action that just happened.
onBeforeRouteLeave(() => {
  notice.value = null;
});

async function onReactivate(name: string) {
  error.value = "";
  notice.value = null;
  try {
    await reactivate(name);
  } catch (e) {
    error.value = categoryErrorMessage(e);
  }
}
</script>

<template>
  <AdminCategoriesPage title="Categorías" :error="error">
    <p class="admin-categories__subtitle">
      Administra los porcentajes que determinan los precios de tus productos.
    </p>
    <AdminButton to="/admin/categories/new" class="admin-categories__add">
      ＋ Agregar categoría
    </AdminButton>
    <ul class="admin-categories__list">
      <li v-for="category in categories" :key="category.name">
        <AdminCategoriesCard
          :category="category"
          @reactivate="onReactivate(category.name)"
        />
      </li>
    </ul>
    <template v-if="notice">
      <AdminNotice role="status">
        <template v-if="notice.kind === 'deactivated'">
          {{ notice.name }} está desactivada. Sus productos no aparecen en el
          catálogo.
        </template>
        <template v-else-if="notice.reassigned > 0">
          {{ notice.name }} se eliminó. Sus productos están en “{{
            notice.reassignedTo
          }}” y sus precios se recalcularon.
        </template>
        <template v-else>{{ notice.name }} se eliminó.</template>
      </AdminNotice>
      <AdminButton
        v-if="notice.kind === 'deleted' && notice.reassigned > 0"
        :to="{
          path: '/admin/products',
          query: { categoria: notice.reassignedTo },
        }"
        variant="light"
        class="admin-categories__reassigned"
      >
        Ver productos reasignados
      </AdminButton>
    </template>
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

.admin-categories__reassigned {
  width: 300px;
}

.admin-categories__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

@media (max-width: 768px) {
  .admin-categories__add,
  .admin-categories__reassigned {
    width: 100%;
  }
}
</style>
