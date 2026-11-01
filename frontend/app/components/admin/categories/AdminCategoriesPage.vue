<script lang="ts" setup>
// Title and spacing shared by every categories page.
defineProps<{
  title: string;
}>();
</script>

<template>
  <div class="category-page">
    <h2 class="category-page__title">{{ title }}</h2>
    <slot />
  </div>
</template>

<style scoped>
.category-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: 40px;
}

.category-page__title {
  font-size: 34px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  color: var(--jogo-text);
}

@media (max-width: 768px) {
  .category-page {
    padding: 18px;
  }

  .category-page__title {
    font-size: 27px;
  }
}
</style>
