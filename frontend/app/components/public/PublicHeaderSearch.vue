<script lang="ts" setup>
import type { LocationQuery } from "vue-router";

defineProps<{
  placeholder: string;
}>();

const route = useRoute();
const inputId = useId();
const searchText = ref("");

// Keep the field in sync with the catalog's ?busqueda= (e.g. on back/forward)
watch(
  () => route.query.busqueda,
  (search) => {
    searchText.value = typeof search === "string" ? search : "";
  },
  { immediate: true },
);

function submitSearch() {
  const search = searchText.value.trim();
  // Searching from the catalog keeps its active filters (e.g. categoria)
  const query: LocationQuery =
    route.path === "/catalogo" ? { ...route.query } : {};

  if (search) {
    query.busqueda = search;
  } else {
    delete query.busqueda;
  }

  navigateTo({ path: "/catalogo", query });
}
</script>

<template>
  <form class="header-search" role="search" @submit.prevent="submitSearch">
    <label class="header-search__label" :for="inputId">Buscar productos</label>
    <input
      :id="inputId"
      v-model="searchText"
      class="header-search__input"
      type="search"
      :placeholder="placeholder"
      enterkeyhint="search"
      autocomplete="off"
    />
  </form>
</template>

<style scoped>
.header-search__label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.header-search__input {
  width: 100%;
  padding: var(--space-3);
  border: 0;
  border-radius: var(--radius-md);
  background-color: var(--jogo-surface);
  color: var(--jogo-text);
  font: inherit;
  font-size: var(--font-size-sm);
}

.header-search__input::placeholder {
  color: var(--jogo-muted);
  opacity: 1;
}

.header-search__input:focus-visible {
  outline: 2px solid var(--jogo-purple);
  outline-offset: 2px;
}
</style>
