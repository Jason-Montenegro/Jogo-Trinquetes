<script lang="ts" setup>
defineProps<{
  title: string;
  confirmLabel: string;
  cancelLabel: string;
}>();

const dialog = ref<HTMLDialogElement | null>(null);
let resolveAnswer: ((confirmed: boolean) => void) | null = null;

/** Resolves true if the user confirms, false if they cancel or dismiss. */
function ask(): Promise<boolean> {
  dialog.value?.showModal();
  return new Promise((resolve) => {
    resolveAnswer = resolve;
  });
}

// Esc, the backdrop and the cancel button all close without a return value.
function onClose() {
  resolveAnswer?.(dialog.value?.returnValue === "confirm");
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
    class="confirm-dialog"
    aria-labelledby="confirm-dialog-title"
    @click="onDialogClick"
    @close="onClose"
  >
    <div class="confirm-dialog__content">
      <h2 id="confirm-dialog-title" class="confirm-dialog__title">
        {{ title }}
      </h2>
      <div class="confirm-dialog__description">
        <slot />
      </div>
      <button
        type="button"
        class="confirm-dialog__confirm"
        @click="dialog?.close('confirm')"
      >
        {{ confirmLabel }}
      </button>
      <button
        type="button"
        class="confirm-dialog__cancel"
        @click="dialog?.close()"
      >
        {{ cancelLabel }}
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.confirm-dialog {
  width: 520px;
  max-width: calc(100vw - 36px);
  margin: auto;
  padding: 0;
  background-color: var(--jogo-surface);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  color: var(--jogo-text);
}

.confirm-dialog::backdrop {
  background-color: rgb(20 10 33 / 0.48);
}

.confirm-dialog__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: 28px var(--space-5);
}

.confirm-dialog__title {
  font-size: 26px;
  font-weight: var(--font-weight-regular);
  line-height: normal;
}

.confirm-dialog__description {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  color: var(--jogo-muted);
}

.confirm-dialog__confirm {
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

.confirm-dialog__cancel {
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 14px;
  color: var(--jogo-purple);
  cursor: pointer;
}

.confirm-dialog__confirm:focus-visible,
.confirm-dialog__cancel:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .confirm-dialog__title {
    font-size: 23px;
  }

  .confirm-dialog__confirm {
    width: 100%;
  }
}
</style>
