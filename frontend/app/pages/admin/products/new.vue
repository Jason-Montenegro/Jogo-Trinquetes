<script lang="ts" setup>
import type { AdminProductInput } from "~/data/adminProducts";

definePageMeta({
  layout: "admin",
  name: "AdminProductsNew",
});

const products = useAdminProducts();

async function createProduct(input: AdminProductInput) {
  products.value.push({
    ...input,
    id: crypto.randomUUID(),
    status: "Activo",
  });
  await navigateTo("/admin/products");
}
</script>

<template>
  <AdminProductsForm @submit="createProduct" />
</template>
