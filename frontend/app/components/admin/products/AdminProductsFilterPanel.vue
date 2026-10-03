<script lang="ts" setup>
import {
  ADMIN_PRODUCT_CATEGORIES,
  ADMIN_PRODUCT_STATUSES,
  type AdminProductCategory,
  type AdminProductStatus,
} from "~/data/adminProducts";

export interface AdminProductFilters {
  category: AdminProductCategory | null;
  status: AdminProductStatus | null;
}

const props = defineProps<{
  filters: AdminProductFilters;
}>();

const emit = defineEmits<{
  apply: [filters: AdminProductFilters];
  clear: [];
}>();

const dialog = ref<HTMLDialogElement | null>(null);
const draft = reactive<AdminProductFilters>({ ...props.filters });

function open() {
  Object.assign(draft, props.filters);
  dialog.value?.showModal();
}

function close() {
  dialog.value?.close();
}

function apply() {
  emit("apply", { ...draft });
  close();
}

function clear() {
  emit("clear");
  close();
}

function onDialogClick(event: MouseEvent) {
  if (event.target === dialog.value) close();
}

defineExpose({ open });
</script>

<template>
  <dialog
    ref="dialog"
    class="filter-panel"
    aria-labelledby="filter-panel-title"
    @click="onDialogClick"
  >
    <div class="filter-panel__content">
      <div class="filter-panel__header">
        <h2 id="filter-panel-title" class="filter-panel__title">Filtros</h2>
        <button
          type="button"
          class="filter-panel__close"
          aria-label="Cerrar filtros"
          @click="close"
        >
          ×
        </button>
      </div>

      <fieldset class="filter-panel__group">
        <legend class="filter-panel__legend">Categoría</legend>
        <div class="filter-panel__categories">
          <label
            class="filter-panel__category"
            :class="{ 'filter-panel__category--selected': !draft.category }"
          >
            <input
              v-model="draft.category"
              type="radio"
              name="category"
              class="filter-panel__input"
              :value="null"
            />
            <span class="filter-panel__radio" aria-hidden="true">{{
              draft.category ? "○" : "●"
            }}</span>
            <span>Todas las categorías</span>
          </label>
          <label
            v-for="category in ADMIN_PRODUCT_CATEGORIES"
            :key="category"
            class="filter-panel__category"
            :class="{
              'filter-panel__category--selected': draft.category === category,
            }"
          >
            <input
              v-model="draft.category"
              type="radio"
              name="category"
              class="filter-panel__input"
              :value="category"
            />
            <span class="filter-panel__radio" aria-hidden="true">{{
              draft.category === category ? "●" : "○"
            }}</span>
            <span>{{ category }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="filter-panel__group">
        <legend class="filter-panel__legend">Estado</legend>
        <div class="filter-panel__statuses">
          <label
            class="filter-panel__status"
            :class="{ 'filter-panel__status--selected': !draft.status }"
          >
            <input
              v-model="draft.status"
              type="radio"
              name="status"
              class="filter-panel__input"
              :value="null"
            />
            Todos
          </label>
          <label
            v-for="status in ADMIN_PRODUCT_STATUSES"
            :key="status"
            class="filter-panel__status"
            :class="{
              'filter-panel__status--selected': draft.status === status,
            }"
          >
            <input
              v-model="draft.status"
              type="radio"
              name="status"
              class="filter-panel__input"
              :value="status"
            />
            {{ status }}
          </label>
        </div>
      </fieldset>

      <button type="button" class="filter-panel__apply" @click="apply">
        Aplicar filtros
      </button>
      <button type="button" class="filter-panel__clear" @click="clear">
        Limpiar filtros
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.filter-panel {
  position: fixed;
  inset: 120px 24px auto auto;
  width: 416px;
  max-width: calc(100vw - 36px);
  max-height: calc(100vh - 144px);
  margin: 0;
  padding: 0;
  overflow-y: auto;
  background-color: var(--jogo-white);
  border: none;
  border-radius: 16px;
  color: var(--jogo-text);
}

.filter-panel::backdrop {
  background-color: rgb(20 10 33 / 0.48);
}

.filter-panel__content {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: var(--space-5);
}

.filter-panel__header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}

.filter-panel__title {
  flex: 1;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
}

.filter-panel__close {
  width: 32px;
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 26px;
  line-height: 1.4;
  color: var(--jogo-muted);
  cursor: pointer;
}

.filter-panel__group {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  border: none;
}

.filter-panel__legend {
  float: left;
  width: 100%;
  font-size: 14px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-muted);
}

.filter-panel__categories {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  clear: both;
}

.filter-panel__category {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  line-height: 1.4;
  cursor: pointer;
}

.filter-panel__category--selected {
  background-color: var(--jogo-lavender);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.filter-panel__radio {
  width: 20px;
  font-weight: var(--font-weight-regular);
  color: var(--jogo-purple);
}

.filter-panel__statuses {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-2);
  clear: both;
}

.filter-panel__status {
  padding: var(--space-2);
  background-color: var(--jogo-surface);
  font-size: 13px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  cursor: pointer;
}

.filter-panel__status--selected {
  background-color: var(--jogo-lavender);
  color: var(--jogo-purple);
}

.filter-panel__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.filter-panel__category:has(:focus-visible),
.filter-panel__status:has(:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.filter-panel__apply {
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

.filter-panel__clear {
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-purple);
  cursor: pointer;
}

.filter-panel__close:focus-visible,
.filter-panel__apply:focus-visible,
.filter-panel__clear:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .filter-panel {
    inset: 64px 18px auto 18px;
    width: auto;
    max-width: none;
    max-height: calc(100vh - 88px);
  }
}
</style>
