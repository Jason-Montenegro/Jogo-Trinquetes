<script lang="ts" setup>
defineProps<{
  label: string;
}>();
</script>

<template>
  <button type="button" class="admin-select">
    <span class="admin-select__label">{{ label }}</span>
    <span class="admin-select__chevron" aria-hidden="true">⌄</span>
  </button>
</template>

<style scoped>
.admin-select {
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

.admin-select:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.admin-select__label {
  flex: 1;
}

.admin-select__chevron {
  width: 20px;
  font-size: var(--font-size-md);
  color: var(--jogo-purple);
  text-align: center;
}
</style>
