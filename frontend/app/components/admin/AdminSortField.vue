<script lang="ts" setup>
export interface AdminSortOption {
  value: string;
  label: string;
}

defineProps<{
  options: AdminSortOption[];
}>();

const model = defineModel<string>({ required: true });

const root = ref<HTMLElement | null>(null);
const isOpen = ref(false);

function select(value: string) {
  model.value = value;
  isOpen.value = false;
}

function onDocumentPointerDown(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node)) {
    isOpen.value = false;
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") isOpen.value = false;
}

onMounted(() => {
  document.addEventListener("pointerdown", onDocumentPointerDown);
  document.addEventListener("keydown", onKeydown);
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentPointerDown);
  document.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <div ref="root" class="admin-sort">
    <button
      type="button"
      class="admin-sort__button"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      <span class="admin-sort__label">
        {{ options.find((option) => option.value === model)?.label }}
      </span>
      <span class="admin-sort__chevron" aria-hidden="true">⌄</span>
    </button>
    <ul v-if="isOpen" class="admin-sort__list" role="listbox">
      <li
        v-for="option in options"
        :key="option.value"
        class="admin-sort__option"
        :class="{ 'admin-sort__option--selected': option.value === model }"
        role="option"
        tabindex="0"
        :aria-selected="option.value === model"
        @click="select(option.value)"
        @keydown.enter.prevent="select(option.value)"
        @keydown.space.prevent="select(option.value)"
      >
        {{ option.label }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.admin-sort {
  position: relative;
}

.admin-sort__button {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  padding: 12px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: 14px;
  line-height: 1.4;
  text-align: left;
  color: var(--jogo-text);
  cursor: pointer;
}

.admin-sort__label {
  flex: 1;
}

.admin-sort__chevron {
  width: 20px;
  font-size: var(--font-size-md);
  color: var(--jogo-purple);
  text-align: center;
}

.admin-sort__list {
  position: absolute;
  top: calc(100% + var(--space-1));
  right: 0;
  left: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-1);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
}

.admin-sort__option {
  padding: var(--space-3);
  border-radius: var(--radius-md);
  font-size: 14px;
  line-height: 1.4;
  cursor: pointer;
}

.admin-sort__option:hover {
  background-color: var(--jogo-surface);
}

.admin-sort__option--selected {
  background-color: var(--jogo-lavender);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.admin-sort__button:focus-visible,
.admin-sort__option:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}
</style>
