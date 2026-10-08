<script lang="ts" setup>
import type { AdminProduct } from "~/data/adminProducts";

const { deactivate } = useAdminProductActions();

const dialog = ref<{ ask: () => Promise<boolean> } | null>(null);
const product = ref<AdminProduct | null>(null);

const productLabel = computed(() =>
  product.value?.platform
    ? `${product.value.name} (${product.value.platform})`
    : product.value?.name,
);

async function open(target: AdminProduct) {
  product.value = target;
  if (await dialog.value?.ask()) deactivate(target.id);
}

defineExpose({ open });
</script>

<template>
  <AdminConfirmDialog
    ref="dialog"
    title="¿Desactivar este producto?"
    confirm-label="Desactivar producto"
    cancel-label="Cancelar"
  >
    <p>{{ productLabel }}</p>
    <p>Dejará de aparecer en el catálogo. Su información se conservará.</p>
  </AdminConfirmDialog>
</template>
