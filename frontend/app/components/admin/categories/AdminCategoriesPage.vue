<script lang="ts" setup>
// Title and spacing shared by every categories page. `notFound` replaces the
// content when the category in the URL does not exist.
defineProps<{
  title: string;
  error?: string;
  notFound?: boolean;
}>();
</script>

<template>
  <div class="category-page">
    <h2 class="category-page__title">{{ title }}</h2>
    <p v-if="error" class="category-page__error" role="alert">{{ error }}</p>
    <template v-if="notFound">
      <p class="category-page__not-found">No encontramos esta categoría.</p>
      <AdminButton
        to="/admin/categories"
        variant="light"
        class="category-page__back"
      >
        Volver a Categorías
      </AdminButton>
    </template>
    <slot v-else />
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

.category-page__error {
  font-size: 14px;
  line-height: 1.4;
  color: var(--color-danger);
}

.category-page__not-found {
  line-height: 1.4;
  color: var(--jogo-muted);
}

.category-page__back {
  width: 300px;
}

@media (max-width: 768px) {
  .category-page {
    padding: 18px;
  }

  .category-page__title {
    font-size: 27px;
  }

  .category-page__back {
    width: 100%;
  }
}
</style>
