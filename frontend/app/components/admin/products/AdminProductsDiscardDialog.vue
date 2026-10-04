<script lang="ts" setup>
const dialog = ref<HTMLDialogElement | null>(null);
let resolveAnswer: ((discard: boolean) => void) | null = null;

/** Resolves true if the user chooses to discard, false to keep editing. */
function ask(): Promise<boolean> {
  dialog.value?.showModal();
  return new Promise((resolve) => {
    resolveAnswer = resolve;
  });
}

// Esc, the backdrop and "Seguir editando" all close without a return value.
function onClose() {
  resolveAnswer?.(dialog.value?.returnValue === "discard");
  resolveAnswer = null;
}

// The dialog itself only receives clicks on its backdrop.
function onDialogClick(event: MouseEvent) {
  if (event.target === dialog.value) dialog.value?.close();
}

defineExpose({ ask });
</script>

<template>
  <dialog
    ref="dialog"
    class="discard-dialog"
    aria-labelledby="discard-dialog-title"
    @click="onDialogClick"
    @close="onClose"
  >
    <div class="discard-dialog__content">
      <h2 id="discard-dialog-title" class="discard-dialog__title">
        ¿Descartar los cambios?
      </h2>
      <p class="discard-dialog__description">
        Tienes cambios sin guardar. Si sales, se perderán.
      </p>
      <button
        type="button"
        class="discard-dialog__confirm"
        @click="dialog?.close('discard')"
      >
        Descartar cambios
      </button>
      <button
        type="button"
        class="discard-dialog__cancel"
        @click="dialog?.close()"
      >
        Seguir editando
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.discard-dialog {
  width: 520px;
  max-width: calc(100vw - 36px);
  margin: auto;
  padding: 0;
  background-color: var(--jogo-surface);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  color: var(--jogo-text);
}

.discard-dialog::backdrop {
  background-color: rgb(20 10 33 / 0.48);
}

.discard-dialog__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: 28px var(--space-5);
}

.discard-dialog__title {
  font-size: 26px;
  font-weight: var(--font-weight-regular);
  line-height: normal;
}

.discard-dialog__description {
  color: var(--jogo-muted);
}

.discard-dialog__confirm {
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

.discard-dialog__cancel {
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 14px;
  color: var(--jogo-purple);
  cursor: pointer;
}

.discard-dialog__confirm:focus-visible,
.discard-dialog__cancel:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .discard-dialog__title {
    font-size: 23px;
  }

  .discard-dialog__confirm {
    width: 100%;
  }
}
</style>
