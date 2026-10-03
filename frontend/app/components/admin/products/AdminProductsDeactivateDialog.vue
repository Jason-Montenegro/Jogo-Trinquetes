<script lang="ts" setup>
import type { AdminProduct } from "~/data/adminProducts";

const emit = defineEmits<{
  confirm: [productId: string];
}>();

const dialog = ref<HTMLDialogElement | null>(null);
const product = ref<AdminProduct | null>(null);

const productLabel = computed(() =>
  product.value?.platform
    ? `${product.value.name} (${product.value.platform})`
    : product.value?.name,
);

function open(target: AdminProduct) {
  product.value = target;
  dialog.value?.showModal();
}

function close() {
  dialog.value?.close();
}

function confirm() {
  if (product.value) emit("confirm", product.value.id);
  close();
}

// The dialog itself only receives clicks on its backdrop.
function onDialogClick(event: MouseEvent) {
  if (event.target === dialog.value) close();
}

defineExpose({ open });
</script>

<template>
  <dialog
    ref="dialog"
    class="deactivate-dialog"
    aria-labelledby="deactivate-dialog-title"
    @click="onDialogClick"
  >
    <div class="deactivate-dialog__content">
      <h2 id="deactivate-dialog-title" class="deactivate-dialog__title">
        ¿Desactivar este producto?
      </h2>
      <div class="deactivate-dialog__description">
        <p>{{ productLabel }}</p>
        <p>Dejará de aparecer en el catálogo. Su información se conservará.</p>
      </div>
      <button type="button" class="deactivate-dialog__confirm" @click="confirm">
        Desactivar producto
      </button>
      <button type="button" class="deactivate-dialog__cancel" @click="close">
        Cancelar
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.deactivate-dialog {
  width: 520px;
  max-width: calc(100vw - 36px);
  margin: auto;
  padding: 0;
  background-color: var(--jogo-surface);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  color: var(--jogo-text);
}

.deactivate-dialog::backdrop {
  background-color: rgb(20 10 33 / 0.48);
}

.deactivate-dialog__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: 28px var(--space-5);
}

.deactivate-dialog__title {
  font-size: 26px;
  font-weight: var(--font-weight-regular);
  line-height: normal;
}

.deactivate-dialog__description {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  color: var(--jogo-muted);
}

.deactivate-dialog__confirm {
  width: 300px;
  max-width: 100%;
  padding: 14px var(--space-4);
  background-color: var(--jogo-purple);
  border: none;
  border-radius: 6px;
  font: inherit;
  font-size: 14px;
  text-align: left;
  color: var(--jogo-white);
  cursor: pointer;
}

.deactivate-dialog__cancel {
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 14px;
  color: var(--jogo-purple);
  cursor: pointer;
}

.deactivate-dialog__confirm:focus-visible,
.deactivate-dialog__cancel:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .deactivate-dialog__title {
    font-size: 23px;
  }

  .deactivate-dialog__confirm {
    width: 100%;
  }
}
</style>
