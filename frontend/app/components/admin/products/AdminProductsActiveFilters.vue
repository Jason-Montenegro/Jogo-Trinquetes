<script lang="ts" setup>
defineProps<{
  labels: string[];
}>();

defineEmits<{
  remove: [index: number];
  clear: [];
}>();
</script>

<template>
  <div class="active-filters">
    <button
      v-for="(label, index) in labels"
      :key="label"
      type="button"
      class="active-filters__chip"
      :aria-label="`Quitar filtro ${label}`"
      @click="$emit('remove', index)"
    >
      <span class="active-filters__label">{{ label }}</span>
      <span class="active-filters__remove" aria-hidden="true">×</span>
    </button>
    <button type="button" class="active-filters__clear" @click="$emit('clear')">
      Limpiar filtros
    </button>
  </div>
</template>

<style scoped>
.active-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-3);
  color: var(--jogo-purple);
}

.active-filters__chip {
  display: flex;
  gap: var(--space-2);
  min-width: 180px;
  padding: 12px;
  background-color: var(--jogo-lavender);
  border: none;
  border-radius: var(--radius-md);
  font: inherit;
  line-height: 1.4;
  text-align: left;
  color: inherit;
  cursor: pointer;
}

.active-filters__label {
  flex: 1;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
}

.active-filters__remove {
  width: 20px;
}

.active-filters__clear {
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: inherit;
  cursor: pointer;
}

.active-filters__chip:focus-visible,
.active-filters__clear:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
