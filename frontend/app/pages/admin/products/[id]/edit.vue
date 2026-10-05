<script lang="ts" setup>
import type { AdminProductInput } from "~/data/adminProducts";

definePageMeta({
  layout: "admin",
  name: "AdminProductsEdit",
});

const products = useAdminProducts();
const route = useRoute();

const product = products.value.find((p) => p.id === route.params.id);

async function updateProduct(input: AdminProductInput) {
  Object.assign(product!, input);
  await navigateTo("/admin/products");
}
</script>

<template>
  <AdminProductsForm
    v-if="product"
    :product="product"
    @submit="updateProduct"
  />
  <div v-else class="product-not-found">
    <NuxtLink to="/admin/products" class="product-not-found__back">
      ← Volver a Productos
    </NuxtLink>
    <p>No encontramos este producto.</p>
  </div>
</template>

<style scoped>
.product-not-found {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: calc(1120px + 88px);
  margin: 0 auto;
  padding: 32px 44px 40px;
  color: var(--jogo-muted);
}

.product-not-found__back {
  align-self: flex-start;
  font-size: 14px;
  color: var(--jogo-purple);
  text-decoration: none;
}

@media (max-width: 768px) {
  .product-not-found {
    padding: 28px 18px 40px;
  }
}
</style>
