<script lang="ts" setup>
import type { AdminProduct } from "~/data/adminProducts";

const emit = defineEmits<{
  deleted: [id: string];
  failed: [message: string];
}>();

const { removePermanently } = useAdminProductActions();

const dialog = ref<{ ask: () => Promise<boolean> } | null>(null);
const product = ref<AdminProduct | null>(null);

const productLabel = computed(() =>
  product.value?.platform
    ? `${product.value.name} (${product.value.platform})`
    : product.value?.name,
);

function deleteErrorMessage(failure: unknown): string {
  const code = (failure as { data?: { error?: { code?: string } } } | undefined)
    ?.data?.error?.code;
  if (code === "PRODUCT_HAS_ORDERS")
    return "Este producto tiene pedidos, así que no se puede eliminar. Desactívalo en su lugar.";
  if (code === "UNKNOWN_PRODUCT") return "Este producto ya no existe.";
  return "No se pudo eliminar el producto. Intenta de nuevo.";
}

async function open(target: AdminProduct) {
  product.value = target;
  if (!(await dialog.value?.ask())) return;
  try {
    await removePermanently(target.id);
    emit("deleted", target.id);
  } catch (failure) {
    emit("failed", deleteErrorMessage(failure));
  }
}

defineExpose({ open });
</script>

<template>
  <AdminConfirmDialog
    ref="dialog"
    title="¿Eliminar este producto?"
    confirm-label="Eliminar producto"
    cancel-label="Cancelar"
  >
    <p>{{ productLabel }}</p>
    <p>
      Se eliminará del sistema. Su información se guarda en el historial de
      productos eliminados.
    </p>
  </AdminConfirmDialog>
</template>
