<script lang="ts" setup>
import type { AdminProduct } from "~/data/adminProducts";

// Records a stock entry or exit right away; it is not part of the product
// form's "Guardar cambios". The shared product list gets the new stock.
const { recordStock } = useAdminProductActions();

const dialog = ref<HTMLDialogElement | null>(null);
const product = ref<AdminProduct | null>(null);
const today = ref(todayInCostaRica());

const form = reactive({
  operation: "add" as StockOperation,
  quantity: "",
  date: today.value,
});
const errors = reactive<{ quantity?: string; date?: string }>({});
const submitError = ref("");
const submitting = ref(false);

const productLabel = computed(() =>
  product.value?.platform
    ? `${product.value.name} (${product.value.platform})`
    : product.value?.name,
);

const quantity = computed(() =>
  /^\d+$/.test(form.quantity.trim()) ? Number(form.quantity) : null,
);
// Shown only while the quantity is valid, so it never displays a negative stock.
const stockAfter = computed(() => {
  if (!product.value || !quantity.value || errors.quantity) return null;
  const after =
    form.operation === "add"
      ? product.value.stock + quantity.value
      : product.value.stock - quantity.value;
  return after < 0 || after > MAX_STOCK ? null : after;
});

const units = (count: number) =>
  `${count} ${count === 1 ? "unidad" : "unidades"}`;

function open(target: AdminProduct) {
  product.value = target;
  today.value = todayInCostaRica();
  form.operation = "add";
  form.quantity = "";
  form.date = today.value;
  errors.quantity = undefined;
  errors.date = undefined;
  submitError.value = "";
  dialog.value?.showModal();
}

watch(
  () => form.quantity,
  () => (errors.quantity = undefined),
);
watch(
  () => form.date,
  () => (errors.date = undefined),
);
watch(
  () => form.operation,
  () => (errors.quantity = undefined),
);

function validate() {
  const stock = product.value?.stock ?? 0;
  const value = quantity.value;
  errors.quantity =
    value === null || value < 1
      ? "Ingresa un número entero, mayor a 0."
      : form.operation === "remove" && value > stock
        ? `Solo hay ${units(stock)} disponibles.`
        : form.operation === "add" && stock + value > MAX_STOCK
          ? "Las existencias superarían el máximo permitido."
          : undefined;
  // A date input is "" when the date is incomplete or does not exist.
  errors.date = !form.date
    ? "Selecciona una fecha válida."
    : form.date > today.value
      ? "La fecha no puede ser posterior a hoy."
      : undefined;
  return !errors.quantity && !errors.date;
}

async function onSubmit() {
  if (!product.value || submitting.value) return;
  submitError.value = "";
  if (!validate()) {
    await nextTick();
    dialog.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  submitting.value = true;
  try {
    await recordStock(product.value.id, {
      operation: form.operation,
      quantity: quantity.value!,
      date: form.date,
    });
    dialog.value?.close();
  } catch (e) {
    submitError.value = stockErrorMessage(e);
  } finally {
    submitting.value = false;
  }
}

// Esc and the backdrop close it, but not while the request is in flight.
function onCancel(event: Event) {
  if (submitting.value) event.preventDefault();
}

function onDialogClick(event: MouseEvent) {
  if (event.target === dialog.value && !submitting.value) dialog.value?.close();
}

defineExpose({ open });
</script>

<template>
  <dialog
    ref="dialog"
    class="stock-dialog"
    aria-labelledby="stock-dialog-title"
    @click="onDialogClick"
    @cancel="onCancel"
  >
    <form class="stock-dialog__content" novalidate @submit.prevent="onSubmit">
      <h2 id="stock-dialog-title" class="stock-dialog__title">
        Actualizar existencias
      </h2>
      <div class="stock-dialog__product">
        <p>{{ productLabel }}</p>
        <p v-if="product">
          Existencias actuales: <strong>{{ units(product.stock) }}</strong>
        </p>
      </div>

      <fieldset class="stock-dialog__operations">
        <legend class="stock-dialog__label">Operación</legend>
        <label
          v-for="operation in STOCK_OPERATIONS"
          :key="operation"
          class="stock-dialog__operation"
          :class="{
            'stock-dialog__operation--selected': form.operation === operation,
          }"
        >
          <input v-model="form.operation" type="radio" :value="operation" />
          <span class="stock-dialog__operation-name">
            {{ STOCK_OPERATION_LABELS[operation] }}
          </span>
          <span class="stock-dialog__operation-hint">
            {{ operation === "add" ? "Agrega unidades" : "Retira unidades" }}
          </span>
        </label>
      </fieldset>

      <div class="stock-dialog__fields">
        <AdminFormTextField
          v-model="form.quantity"
          :error="errors.quantity"
          label="Cantidad"
          placeholder="0"
          inputmode="numeric"
        />
        <AdminFormTextField
          v-model="form.date"
          :error="errors.date"
          label="Fecha"
          type="date"
          :max="today"
        />
      </div>

      <p class="stock-dialog__result" aria-live="polite">
        <template v-if="stockAfter !== null">
          Existencias después: <strong>{{ units(stockAfter) }}</strong>
        </template>
      </p>

      <p v-if="submitError" class="stock-dialog__error" role="alert">
        {{ submitError }}
      </p>

      <div class="stock-dialog__actions">
        <button
          type="submit"
          class="stock-dialog__confirm"
          :disabled="submitting"
        >
          {{ submitting ? "Registrando…" : "Registrar actualización" }}
        </button>
        <button
          type="button"
          class="stock-dialog__cancel"
          :disabled="submitting"
          @click="dialog?.close()"
        >
          Cancelar
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.stock-dialog {
  width: 560px;
  max-width: calc(100vw - 36px);
  margin: auto;
  padding: 0;
  background-color: var(--jogo-surface);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  color: var(--jogo-text);
}

.stock-dialog::backdrop {
  background-color: var(--jogo-overlay);
}

.stock-dialog__content {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 28px var(--space-5);
  line-height: 1.4;
}

.stock-dialog__title {
  font-size: 26px;
  font-weight: var(--font-weight-regular);
  line-height: normal;
}

.stock-dialog__product {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  color: var(--jogo-muted);
}

.stock-dialog__product strong,
.stock-dialog__result strong {
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.stock-dialog__operations {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-3);
  min-width: 0;
  padding: 0;
  border: none;
}

.stock-dialog__label {
  margin-bottom: var(--space-2);
  padding: 0;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  color: var(--jogo-muted);
}

.stock-dialog__operation {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 14px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  cursor: pointer;
}

.stock-dialog__operation--selected {
  padding: 11px 13px;
  border: 2px solid var(--jogo-purple);
}

/* The card is the control; the radio stays for keyboard and screen readers. */
.stock-dialog__operation input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.stock-dialog__operation:has(input:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.stock-dialog__operation-name {
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.stock-dialog__operation-hint {
  font-size: 13px;
  color: var(--jogo-muted);
}

.stock-dialog__fields {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-4);
}

.stock-dialog__result {
  min-height: 1.4em;
  color: var(--jogo-muted);
}

.stock-dialog__error {
  color: var(--color-danger);
}

.stock-dialog__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
}

.stock-dialog__confirm {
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

.stock-dialog__cancel {
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 14px;
  color: var(--jogo-purple);
  cursor: pointer;
}

.stock-dialog__confirm:disabled,
.stock-dialog__cancel:disabled {
  opacity: 0.6;
  cursor: wait;
}

.stock-dialog__confirm:focus-visible,
.stock-dialog__cancel:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .stock-dialog__title {
    font-size: 23px;
  }

  .stock-dialog__fields {
    grid-template-columns: 1fr;
  }

  .stock-dialog__confirm {
    width: 100%;
  }
}
</style>
