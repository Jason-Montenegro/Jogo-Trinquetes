<template>
  <div class="category-actions">
    <slot />
  </div>
</template>

<style scoped>
.category-actions {
  display: flex;
  gap: var(--space-3);
}

.category-actions :slotted(*) {
  width: 300px;
}

@media (max-width: 768px) {
  .category-actions {
    flex-direction: column;
  }

  .category-actions :slotted(*) {
    width: 100%;
  }
}
</style>
