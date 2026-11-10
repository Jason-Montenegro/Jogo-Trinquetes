<script lang="ts" setup>
import type { AdminProduct, AdminProductInput } from "~/data/adminProducts";

definePageMeta({
  layout: "admin",
  name: "AdminProductsEdit",
  middleware: "admin",
});

const products = useAdminProducts();
const route = useRoute();

await Promise.all([
  useAsyncData("admin-products", useAdminProductsLoader()),
  useAsyncData("admin-categories", useAdminCategoriesLoader()),
]);
const { update } = useAdminProductActions();
const error = ref("");

const product = computed(() =>
  products.value.find((p) => p.id === route.params.id),
);
const stockDialog = ref<{ open: (product: AdminProduct) => void } | null>(null);

async function updateProduct(
  input: AdminProductInput,
  files: Map<string, File>,
) {
  if (!product.value) return;
  error.value = "";
  try {
    await update(product.value.id, input, files, product.value.images ?? []);
    await navigateTo("/admin/products");
  } catch (e) {
    error.value = apiErrorMessage(e);
  }
}
</script>

<template>
  <div>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    <AdminProductsForm
      v-if="product"
      :product="product"
      @submit="updateProduct"
      @edit-stock="product && stockDialog?.open(product)"
    />
    <div v-else class="product-not-found">
      <NuxtLink to="/admin/products" class="product-not-found__back">
        ← Volver a Productos
      </NuxtLink>
      <p>No encontramos este producto.</p>
    </div>
    <AdminProductsStockDialog ref="stockDialog" />
  </div>
</template>

<style scoped>
.form-error {
  margin: var(--space-4) 44px 0;
  color: var(--color-error, #b00020);
}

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
