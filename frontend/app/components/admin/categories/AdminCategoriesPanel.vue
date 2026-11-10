<script lang="ts" setup>
// White card with the content of a categories page.
defineProps<{
  narrow?: boolean;
}>();
</script>

<template>
  <section class="category-panel" :class="{ 'category-panel--narrow': narrow }">
    <slot />
  </section>
</template>

<style scoped>
.category-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 760px;
  max-width: 100%;
  padding: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.category-panel--narrow {
  width: 680px;
}

@media (max-width: 768px) {
  .category-panel {
    width: auto;
  }
}
</style>
