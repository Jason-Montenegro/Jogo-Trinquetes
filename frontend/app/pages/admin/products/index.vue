<script lang="ts" setup>
definePageMeta({
  layout: "admin",
  name: "AdminProducts",
});
</script>

<template>
  <div class="admin-products">
    <h2 class="admin-products__title">Productos</h2>
    <p class="admin-products__subtitle">
      Administra tus productos y sus existencias.
    </p>
  </div>
</template>

<style scoped>
.admin-products {
  padding: 40px 44px;
}

.admin-products__title {
  font-size: 36px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.admin-products__subtitle {
  font-size: 15px;
  color: var(--jogo-muted);
}
</style>
