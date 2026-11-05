<script lang="ts" setup>
import type { AdminProduct } from "~/data/adminProducts";
import type { AdminProductFilters } from "~/components/admin/products/AdminProductsFilterPanel.vue";

definePageMeta({
  layout: "admin",
  name: "AdminProducts",
  middleware: "admin",
});

const DESKTOP_PAGE_SIZE = 12;
const MOBILE_PAGE_SIZE = 8;

const route = useRoute();
const pageSize = ref(DESKTOP_PAGE_SIZE);
const products = useAdminProducts();
const categories = useAdminCategories();
await Promise.all([
  useAsyncData("admin-products", useAdminProductsLoader()),
  useAsyncData("admin-categories", useAdminCategoriesLoader()),
]);
const { reactivate } = useAdminProductActions();
const deactivateDialog = ref<{ open: (product: AdminProduct) => void } | null>(
  null,
);
const sortOptions = [
  { value: "name-asc", label: "Ordenar: nombre A–Z" },
  { value: "name-desc", label: "Ordenar: nombre Z–A" },
];
const sort = ref("name-asc");
const search = ref("");
// ?categoria= comes from "Ver productos reasignados" on the categories page.
const requestedCategory = categories.value.find(
  (category) => category.name === route.query.categoria,
);
const filters = ref<AdminProductFilters>({
  category: requestedCategory?.name ?? null,
  status: null,
});
const currentPage = ref(1);
const filterPanel = ref<{ open: () => void } | null>(null);

onMounted(() => {
  const mobileQuery = window.matchMedia("(max-width: 768px)");
  const update = () => {
    pageSize.value = mobileQuery.matches ? MOBILE_PAGE_SIZE : DESKTOP_PAGE_SIZE;
  };
  update();
  mobileQuery.addEventListener("change", update);
  onBeforeUnmount(() => mobileQuery.removeEventListener("change", update));
});

// Case and accent insensitive, so "pokemon" finds "Pokémon".
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const filteredProducts = computed(() => {
  const query = normalize(search.value.trim());
  return products.value
    .filter(
      (product) =>
        (!query ||
          normalize(product.name).includes(query) ||
          normalize(product.sku).includes(query)) &&
        (!filters.value.category ||
          product.category === filters.value.category) &&
        (!filters.value.status || product.status === filters.value.status),
    )
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name, "es") *
        (sort.value === "name-desc" ? -1 : 1),
    );
});

const totalProducts = computed(() => filteredProducts.value.length);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(totalProducts.value / pageSize.value)),
);
const firstItem = computed(() => (currentPage.value - 1) * pageSize.value);
const visibleProducts = computed(() =>
  filteredProducts.value.slice(
    firstItem.value,
    firstItem.value + pageSize.value,
  ),
);

const isCatalogEmpty = computed(() => products.value.length === 0);

const activeFilters = computed(() =>
  (["category", "status"] as const).flatMap((key) => {
    const label = filters.value[key];
    return label ? [{ key, label }] : [];
  }),
);

const hasActiveFilters = computed(() => activeFilters.value.length > 0);

function removeActiveFilter(key: keyof AdminProductFilters) {
  filters.value = { ...filters.value, [key]: null };
}

function clearFilters() {
  filters.value = { category: null, status: null };
}

function clearSearchAndFilters() {
  search.value = "";
  clearFilters();
}

// Any change to the results goes back to the first page; resizing between
// mobile and desktop keeps the current page valid.
watch([search, filters, sort], () => {
  currentPage.value = 1;
});
watch(totalPages, (pages) => {
  if (currentPage.value > pages) currentPage.value = pages;
});
</script>

<template>
  <div class="admin-products">
    <div class="admin-products__title-row">
      <h2 class="admin-products__title">Productos</h2>
      <NuxtLink to="/admin/products/new" class="admin-products__add-button">
        ＋ Agregar producto
      </NuxtLink>
    </div>
    <p class="admin-products__subtitle">
      Administra tus productos y sus existencias.
    </p>
    <AdminSearchField
      v-model="search"
      placeholder="Buscar por nombre o código"
      label="Buscar productos por nombre o código"
    />
    <div class="admin-products__filters">
      <AdminSelectField
        :label="`Categoría: ${filters.category?.toLowerCase() ?? 'todas'}`"
        class="filters__category"
        @click="filterPanel?.open()"
      />
      <AdminSelectField
        :label="`Estado: ${filters.status?.toLowerCase() ?? 'todos'}`"
        class="filters__status"
        @click="filterPanel?.open()"
      />
    </div>
    <AdminProductsActiveFilters
      v-if="hasActiveFilters"
      :filters="activeFilters"
      @remove="removeActiveFilter"
      @clear="clearFilters"
    />
    <div class="admin-products__results-row">
      <p class="admin-products__results">
        <template v-if="totalProducts === 0">0 resultados</template>
        <template v-else>
          Mostrando {{ firstItem + 1 }}–{{
            firstItem + visibleProducts.length
          }}
          de {{ totalProducts }} productos
        </template>
      </p>
      <AdminSortField
        v-model="sort"
        :options="sortOptions"
        class="admin-products__sort"
      />
    </div>

    <AdminProductsEmptyState
      v-if="isCatalogEmpty"
      title="Aún no hay productos registrados"
      description="Agrega el primer producto para comenzar."
      action-label="Agregar producto"
      @action="navigateTo('/admin/products/new')"
    />
    <AdminProductsEmptyState
      v-else-if="totalProducts === 0"
      title="No encontramos productos"
      description="Prueba otra búsqueda o cambia los filtros."
      action-label="Limpiar búsqueda y filtros"
      wide-action
      @action="clearSearchAndFilters"
    />
    <template v-else>
      <ul class="admin-products__grid">
        <li v-for="product in visibleProducts" :key="product.id">
          <AdminProductsCard
            :product="product"
            @deactivate="deactivateDialog?.open(product)"
            @reactivate="reactivate(product.id)"
          />
        </li>
      </ul>
      <AdminPagination v-model="currentPage" :total-pages="totalPages" />
    </template>

    <AdminProductsDeactivateDialog ref="deactivateDialog" />
    <AdminProductsFilterPanel
      ref="filterPanel"
      :filters="filters"
      @apply="filters = $event"
      @clear="clearFilters"
    />
  </div>
</template>

<style scoped>
.admin-products {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: calc(1120px + 88px);
  margin: 0 auto;
  padding: 40px 44px;
}

.admin-products__title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.admin-products__title {
  font-size: 36px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.admin-products__add-button {
  display: block;
  flex-shrink: 0;
  text-align: center;
  text-decoration: none;
  width: 240px;
  padding: var(--space-3);
  background-color: var(--jogo-purple);
  border: none;
  border-radius: var(--radius-md);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-white);
  cursor: pointer;
}

.admin-products__add-button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.admin-products__subtitle {
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.admin-products__filters {
  display: flex;
  gap: var(--space-3);
}

.filters__category {
  width: 300px;
}

.filters__status {
  width: 260px;
}

.admin-products__results-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.admin-products__results {
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.admin-products__sort {
  width: 320px;
}

.admin-products__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 18px;
}

@media (max-width: 768px) {
  .admin-products {
    padding: 28px 18px 40px;
  }

  .admin-products__title-row {
    flex-direction: column;
  }

  .admin-products__title {
    font-size: 30px;
  }

  .admin-products__add-button {
    width: 100%;
  }

  .admin-products__filters,
  .admin-products__results-row {
    flex-direction: column;
  }

  .filters__category,
  .filters__status,
  .admin-products__sort {
    width: 100%;
  }

  .admin-products__grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 22px;
  }
}
</style>
