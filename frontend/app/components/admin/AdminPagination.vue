<script lang="ts" setup>
const props = defineProps<{
  totalPages: number;
}>();

const currentPage = defineModel<number>({ default: 1 });

const items = computed<(number | "…")[]>(() => {
  const wanted = new Set([
    1,
    props.totalPages,
    currentPage.value - 1,
    currentPage.value,
    currentPage.value + 1,
  ]);
  const pages = [...wanted]
    .filter((page) => page >= 1 && page <= props.totalPages)
    .sort((a, b) => a - b);

  const result: (number | "…")[] = [];
  pages.forEach((page, index) => {
    const previous = pages[index - 1];
    if (previous !== undefined && page - previous > 1) {
      result.push(page - previous === 2 ? page - 1 : "…");
    }
    result.push(page);
  });
  return result;
});

function goTo(page: number) {
  currentPage.value = Math.min(Math.max(page, 1), props.totalPages);
}
</script>

<template>
  <nav v-if="totalPages > 1" class="admin-pagination" aria-label="Paginación">
    <ul class="admin-pagination__pages">
      <li>
        <button
          type="button"
          class="admin-pagination__page admin-pagination__page--prev"
          aria-label="Página anterior"
          :disabled="currentPage === 1"
          @click="goTo(currentPage - 1)"
        >
          ‹
        </button>
      </li>
      <li v-for="(item, index) in items" :key="`${item}-${index}`">
        <span v-if="item === '…'" class="admin-pagination__page">…</span>
        <button
          v-else
          type="button"
          class="admin-pagination__page"
          :class="{ 'admin-pagination__page--active': item === currentPage }"
          :aria-current="item === currentPage ? 'page' : undefined"
          @click="goTo(item)"
        >
          {{ item }}
        </button>
      </li>
      <li>
        <button
          type="button"
          class="admin-pagination__page"
          aria-label="Página siguiente"
          :disabled="currentPage === totalPages"
          @click="goTo(currentPage + 1)"
        >
          ›
        </button>
      </li>
    </ul>
    <p class="admin-pagination__summary">
      Página {{ currentPage }} de {{ totalPages }}
    </p>
  </nav>
</template>

<style scoped>
.admin-pagination {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}

.admin-pagination__pages {
  display: flex;
  justify-content: center;
  gap: var(--space-2);
}

.admin-pagination__page {
  display: block;
  width: 44px;
  padding: 10px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  text-align: center;
  color: var(--jogo-purple);
  cursor: pointer;
}

.admin-pagination__page:disabled {
  cursor: default;
}

.admin-pagination__page--prev {
  color: var(--jogo-muted);
}

.admin-pagination__page--active {
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
}

.admin-pagination__page:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.admin-pagination__summary {
  font-size: 13px;
  line-height: 1.4;
  color: var(--jogo-muted);
}
</style>
