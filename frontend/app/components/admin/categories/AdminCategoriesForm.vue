<script lang="ts" setup>
import type { AdminCategory, AdminCategoryInput } from "~/data/adminCategories";

// Shared by the "new" and "edit" pages. Without `category` it creates.
const props = defineProps<{
  category?: AdminCategory;
  saving?: boolean;
}>();

const emit = defineEmits<{
  submit: [input: AdminCategoryInput];
}>();

const categories = useAdminCategories();
const formEl = ref<HTMLFormElement | null>(null);

const form = reactive({
  name: props.category?.name ?? "",
  importPercent: String(props.category?.importPercent ?? 0),
  profitPercent: String(props.category?.profitPercent ?? 0),
});

type FieldName = keyof typeof form;
const errors = reactive<Partial<Record<FieldName, string>>>({});

const REQUIRED = "Este campo es obligatorio.";
const INVALID_PERCENT = "Ingresa un porcentaje válido, mayor o igual a cero.";
const MAX_NAME_LENGTH = 50;
const MAX_PROFIT_PERCENT = 999.99;

// Same rule as the backend: names that only differ in case or accents clash.
const isTaken = (name: string) =>
  categories.value.some(
    (other) =>
      other.name !== props.category?.name &&
      other.name.localeCompare(name, "es", { sensitivity: "base" }) === 0,
  );

function validate() {
  const found: Partial<Record<FieldName, string>> = {};
  const name = form.name.trim();
  if (!name) found.name = REQUIRED;
  else if (name.length > MAX_NAME_LENGTH)
    found.name = `Usa como máximo ${MAX_NAME_LENGTH} caracteres.`;
  else if (isTaken(name))
    found.name = "Ya existe una categoría con este nombre.";
  if (Number.isNaN(parseDecimal(form.importPercent)))
    found.importPercent = INVALID_PERCENT;
  const profit = parseDecimal(form.profitPercent);
  if (Number.isNaN(profit)) found.profitPercent = INVALID_PERCENT;
  else if (profit > MAX_PROFIT_PERCENT)
    found.profitPercent = `Ingresa un porcentaje menor o igual a ${MAX_PROFIT_PERCENT}.`;

  (Object.keys(form) as FieldName[]).forEach((field) => {
    errors[field] = found[field];
  });
  return Object.keys(found).length === 0;
}

// Clear a field's error as soon as the user edits it.
(Object.keys(form) as FieldName[]).forEach((field) => {
  watch(
    () => form[field],
    () => {
      errors[field] = undefined;
    },
  );
});

async function onSubmit() {
  if (!validate()) {
    await nextTick();
    formEl.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  emit("submit", {
    name: form.name.trim(),
    importPercent: parseDecimal(form.importPercent),
    profitPercent: parseDecimal(form.profitPercent),
  });
}
</script>

<template>
  <form
    ref="formEl"
    class="category-form"
    novalidate
    @submit.prevent="onSubmit"
  >
    <AdminFormReadonlyField
      v-if="category?.protected"
      label="Nombre"
      :value="category.name"
    />
    <AdminFormTextField
      v-else
      v-model="form.name"
      :error="errors.name"
      label="Nombre"
      placeholder="Nombre de la categoría"
    />
    <AdminFormTextField
      v-model="form.importPercent"
      :error="errors.importPercent"
      label="Importación (%)"
      inputmode="decimal"
    />
    <AdminFormTextField
      v-model="form.profitPercent"
      :error="errors.profitPercent"
      label="Ganancia sobre el costo (%)"
      inputmode="decimal"
    />
    <AdminNotice v-if="category?.protected">
      Esta categoría no puede eliminarse ni desactivarse. Sus porcentajes son
      editables.
    </AdminNotice>
    <AdminNotice v-else-if="category">
      Los precios de los productos se recalcularán al cambiar estos porcentajes.
      Los pedidos anteriores conservarán sus precios.
    </AdminNotice>
    <div class="category-form__actions">
      <AdminButton
        type="submit"
        class="category-form__action"
        :disabled="saving"
      >
        Guardar categoría
      </AdminButton>
      <AdminButton
        to="/admin/categories"
        variant="light"
        class="category-form__action"
      >
        Cancelar
      </AdminButton>
    </div>
  </form>
</template>

<style scoped>
.category-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 760px;
  max-width: 100%;
  padding: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.category-form__actions {
  display: flex;
  gap: var(--space-3);
}

.category-form__action {
  width: 300px;
}

@media (max-width: 768px) {
  .category-form {
    width: auto;
  }

  .category-form__actions {
    flex-direction: column;
  }

  .category-form__action {
    width: 100%;
  }
}
</style>
