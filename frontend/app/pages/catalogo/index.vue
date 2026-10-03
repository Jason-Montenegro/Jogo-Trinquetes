<script lang="ts" setup>
import { categoryOptions, products } from "~/data/products";
import type { CategorySlug } from "~/data/products";

definePageMeta({
  name: "Catálogo",
});

const PAGE_SIZE = 12;

type SortKey = "name-asc" | "name-desc" | "price-asc" | "price-desc";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "name-asc", label: "Ordenar: nombre A–Z" },
  { value: "name-desc", label: "Ordenar: nombre Z–A" },
  { value: "price-asc", label: "Ordenar: precio menor a mayor" },
  { value: "price-desc", label: "Ordenar: precio mayor a menor" },
];

const route = useRoute();

const query = computed(() =>
  typeof route.query.busqueda === "string" ? route.query.busqueda.trim() : "",
);

const category = computed<CategorySlug | "">(() => {
  const value = route.query.categoria;
  return categoryOptions.some((option) => option.slug === value)
    ? (value as CategorySlug)
    : "";
});

const sort = computed<SortKey>(() => {
  const value = route.query.orden;
  return sortOptions.some((option) => option.value === value)
    ? (value as SortKey)
    : "name-asc";
});

const requestedPage = computed(() => {
  const value = Number(route.query.pagina);
  return Number.isInteger(value) && value > 0 ? value : 1;
});

const collator = new Intl.Collator("es", { sensitivity: "base" });

const filtered = computed(() => {
  const term = query.value.toLocaleLowerCase("es");
  const result = products.filter(
    (product) =>
      (!category.value || product.category === category.value) &&
      (!term || product.name.toLocaleLowerCase("es").includes(term)),
  );

  return result.sort((a, b) => {
    switch (sort.value) {
      case "name-desc":
        return collator.compare(b.name, a.name);
      case "price-asc":
        return a.price - b.price;
      case "price-desc":
        return b.price - a.price;
      default:
        return collator.compare(a.name, b.name);
    }
  });
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)),
);
const page = computed(() => Math.min(requestedPage.value, totalPages.value));
const firstIndex = computed(() => (page.value - 1) * PAGE_SIZE);
const visibleProducts = computed(() =>
  filtered.value.slice(firstIndex.value, firstIndex.value + PAGE_SIZE),
);

const resultsLabel = computed(() => {
  const total = filtered.value.length;
  if (total === 0) return "0 resultados";
  const from = firstIndex.value + 1;
  const to = firstIndex.value + visibleProducts.value.length;
  return `Mostrando ${from}–${to} de ${total} ${total === 1 ? "producto" : "productos"}`;
});

// 1 2 … 17 style list: first, last, and the pages around the current one.
const pageItems = computed<(number | "…")[]>(() => {
  const total = totalPages.value;
  const shown = new Set(
    [1, page.value - 1, page.value, page.value + 1, total].filter(
      (n) => n >= 1 && n <= total,
    ),
  );
  const sorted = [...shown].sort((a, b) => a - b);
  const items: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    const previous = sorted[i - 1];
    if (previous !== undefined && n - previous > 1) items.push("…");
    items.push(n);
  });
  return items;
});

function withQuery(changes: Record<string, string | number | undefined>) {
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries({ ...route.query, ...changes })) {
    if (typeof value === "string" && value) next[key] = value;
    if (typeof value === "number") next[key] = String(value);
  }
  return { path: "/catalogo", query: next };
}

function onCategoryChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  navigateTo(withQuery({ categoria: value || undefined, pagina: undefined }));
}

function onSortChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  navigateTo(
    withQuery({
      orden: value === "name-asc" ? undefined : value,
      pagina: undefined,
    }),
  );
}

function clearFilters() {
  navigateTo({ path: "/catalogo" });
}

const isCatalogEmpty = products.length === 0;
</script>

<template>
  <div class="catalog">
    <h1 class="catalog__title">Catálogo</h1>

    <div class="catalog__filters">
      <label class="selector selector--category">
        <span class="visually-hidden">Categoría</span>
        <select :value="category" @change="onCategoryChange">
          <option value="">Categoría: todas</option>
          <option
            v-for="option in categoryOptions"
            :key="option.slug"
            :value="option.slug"
          >
            Categoría: {{ option.label }}
          </option>
        </select>
        <span class="selector__arrow" aria-hidden="true">⌄</span>
      </label>
    </div>

    <div class="catalog__summary">
      <p class="catalog__count" aria-live="polite">{{ resultsLabel }}</p>
      <label class="selector selector--sort">
        <span class="visually-hidden">Ordenar por</span>
        <select :value="sort" @change="onSortChange">
          <option
            v-for="option in sortOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
        <span class="selector__arrow" aria-hidden="true">⌄</span>
      </label>
    </div>

    <section v-if="isCatalogEmpty" class="empty-state">
      <h2>Nuestro catálogo estará disponible pronto</h2>
      <p>Vuelve más adelante para descubrir nuestras novedades.</p>
    </section>

    <section v-else-if="filtered.length === 0" class="empty-state">
      <h2>No encontramos productos</h2>
      <p>Prueba otra búsqueda o cambia los filtros.</p>
      <button type="button" class="btn" @click="clearFilters">
        Limpiar búsqueda y filtros
      </button>
    </section>

    <template v-else>
      <ul class="catalog__grid">
        <li v-for="product in visibleProducts" :key="product.codigo">
          <PublicProductCard
            :name="product.name"
            :price="formatPrice(product.price)"
            :image="product.images[0]"
            :available="product.stock > 0"
            :to="`/catalogo/${encodeURIComponent(product.codigo)}`"
          />
        </li>
      </ul>

      <nav v-if="totalPages > 1" class="pagination" aria-label="Paginación">
        <ul class="pagination__pages">
          <li>
            <span v-if="page === 1" class="page page--disabled">‹</span>
            <NuxtLink
              v-else
              :to="withQuery({ pagina: page - 1 })"
              class="page"
              aria-label="Página anterior"
              >‹</NuxtLink
            >
          </li>
          <li v-for="(item, index) in pageItems" :key="`${item}-${index}`">
            <span v-if="item === '…'" class="page">…</span>
            <NuxtLink
              v-else
              :to="withQuery({ pagina: item })"
              class="page"
              :class="{ 'page--current': item === page }"
              :aria-current="item === page ? 'page' : undefined"
              >{{ item }}</NuxtLink
            >
          </li>
          <li>
            <span v-if="page === totalPages" class="page page--disabled"
              >›</span
            >
            <NuxtLink
              v-else
              :to="withQuery({ pagina: page + 1 })"
              class="page"
              aria-label="Página siguiente"
              >›</NuxtLink
            >
          </li>
        </ul>
        <p class="pagination__label">Página {{ page }} de {{ totalPages }}</p>
      </nav>
    </template>
  </div>
</template>

<style scoped>
.catalog {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: min(100% - 2 * var(--space-5), 1120px);
  margin: 0 auto;
  padding: 40px 0 48px;
  line-height: 1.4;
}

.catalog__title {
  color: var(--jogo-text);
  font-size: 36px;
  font-weight: var(--font-weight-semibold);
}

.catalog__summary {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
}

.catalog__count {
  color: var(--jogo-muted);
  font-size: var(--font-size-sm);
}

/* ---------- Selectors ---------- */
.selector {
  position: relative;
  display: block;
}

.selector--category {
  width: 300px;
}

.selector--sort {
  width: 320px;
}

.selector select {
  width: 100%;
  padding: 12px 40px 12px 12px;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  background-color: var(--jogo-white);
  color: var(--jogo-text);
  font: inherit;
  font-size: var(--font-size-sm);
  line-height: 1.4;
  cursor: pointer;
  appearance: none;
}

.selector select:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.selector__arrow {
  position: absolute;
  top: 50%;
  right: 12px;
  color: var(--jogo-purple);
  font-size: var(--font-size-md);
  pointer-events: none;
  transform: translateY(-60%);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ---------- Product grid ---------- */
/* As many columns as fit (cards at least 140px wide), never more than 4 */
.catalog__grid {
  display: grid;
  grid-template-columns: repeat(
    auto-fill,
    minmax(max(140px, (100% - 3 * 18px) / 4), 1fr)
  );
  gap: 24px 18px;
}

/* ---------- Empty / no results ---------- */
.empty-state {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
  padding: 64px 48px;
  border-radius: 16px;
  background-color: var(--jogo-surface);
  text-align: center;
}

.empty-state h2 {
  color: var(--jogo-text);
  font-size: 28px;
  font-weight: var(--font-weight-semibold);
}

.empty-state p {
  color: var(--jogo-muted);
}

.btn {
  width: 300px;
  padding: 12px;
  border: 0;
  border-radius: var(--radius-md);
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.btn:hover {
  opacity: 0.9;
}

.btn:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/* ---------- Pagination ---------- */
.pagination {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
}

.pagination__pages {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.page {
  display: block;
  min-width: 44px;
  padding: 10px;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  background-color: var(--jogo-white);
  color: var(--jogo-purple);
  font-weight: var(--font-weight-medium);
  text-align: center;
  text-decoration: none;
}

a.page:hover {
  background-color: var(--jogo-surface);
}

a.page:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.page--current,
a.page--current:hover {
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
}

.page--disabled {
  color: var(--jogo-muted);
}

.pagination__label {
  color: var(--jogo-muted);
  font-size: 13px;
}

@media (max-width: 768px) {
  .catalog {
    width: auto;
    margin-inline: 18px;
    padding: var(--space-5) 0 var(--space-6);
  }

  .catalog__title {
    font-size: 30px;
  }

  .catalog__summary {
    flex-direction: column;
  }

  .selector--category,
  .selector--sort,
  .btn {
    width: 100%;
  }

  .empty-state {
    padding: 48px var(--space-5);
  }

  .empty-state h2 {
    font-size: var(--font-size-2xl);
  }
}
</style>
