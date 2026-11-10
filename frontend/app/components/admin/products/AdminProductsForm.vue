<script lang="ts" setup>
import type { AdminProduct, AdminProductInput } from "~/data/adminProducts";
import type { AdminProductImage } from "~/components/admin/products/AdminProductsImageGallery.vue";

// Shared by the "new" and "edit" pages. Without `product` it creates.
const props = defineProps<{
  product?: AdminProduct;
}>();

const emit = defineEmits<{
  submit: [input: AdminProductInput, files: Map<string, File>];
  editStock: [];
}>();

const products = useAdminProducts();
const categories = useAdminCategories();
const categoryNames = computed(() =>
  categories.value.map((category) => category.name),
);
const formEl = ref<HTMLFormElement | null>(null);

const form = reactive({
  sku: props.product?.sku ?? "",
  name: props.product?.name ?? "",
  category: props.product?.category ?? "",
  stock: String(props.product?.stock ?? 0),
  description: props.product?.description ?? "",
  cost:
    props.product?.cost === undefined ? "0.00" : props.product.cost.toFixed(2),
  allowsBackToBack: props.product?.allowsBackToBack ?? false,
});

// The percentages come from the category and are not edited here.
const selectedCategory = computed(() =>
  categories.value.find((category) => category.name === form.category),
);
const percentText = (value: number | undefined) =>
  value === undefined ? "—" : String(value);

const pricing = computed(() =>
  calculateProductPricing({
    cost: parseDecimal(form.cost) || 0,
    importPercent: selectedCategory.value?.importPercent ?? 0,
    profitPercent: selectedCategory.value?.profitPercent ?? 0,
  }),
);

const initialUrls =
  props.product?.images ?? (props.product?.image ? [props.product.image] : []);
const images = ref<AdminProductImage[]>(
  initialUrls.map((url) => ({ id: crypto.randomUUID(), url })),
);
const principalId = ref<string | null>(images.value[0]?.id ?? null);
const fileInput = ref<HTMLInputElement | null>(null);
const newPreviewUrls = new Set<string>();
const newFiles = new Map<string, File>();
let saved = false;

function addImages(event: Event) {
  const input = event.target as HTMLInputElement;
  for (const file of Array.from(input.files ?? [])) {
    if (!file.type.startsWith("image/")) continue;
    const image = { id: crypto.randomUUID(), url: URL.createObjectURL(file) };
    newPreviewUrls.add(image.url);
    newFiles.set(image.url, file);
    images.value.push(image);
    principalId.value ??= image.id;
  }
  input.value = "";
}

function removeImage(id: string) {
  const image = images.value.find((item) => item.id === id);
  if (image && newPreviewUrls.delete(image.url)) {
    newFiles.delete(image.url);
    URL.revokeObjectURL(image.url);
  }
  images.value = images.value.filter((item) => item.id !== id);
  if (principalId.value === id) principalId.value = images.value[0]?.id ?? null;
}

// Previews that were never saved would leak otherwise.
onBeforeUnmount(() => {
  if (!saved) newPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
});

// Unsaved changes: any difference from what the form loaded with.
const snapshot = () =>
  JSON.stringify([
    { ...form },
    images.value.map((image) => image.url),
    images.value.find((image) => image.id === principalId.value)?.url ?? null,
  ]);
const initialSnapshot = snapshot();
const isDirty = computed(() => snapshot() !== initialSnapshot);

const discardDialog = ref<{ ask: () => Promise<boolean> } | null>(null);

// Covers Cancelar, "Volver a Productos", the sidebar and the back button.
onBeforeRouteLeave(async () => {
  if (saved || !isDirty.value) return true;
  return (await discardDialog.value?.ask()) ?? true;
});

type FieldName = keyof typeof form;
const errors = reactive<Partial<Record<FieldName, string>>>({});

const REQUIRED = "Este campo es obligatorio.";
const INVALID_NUMBER = "Ingresa un número válido, mayor o igual a 0.";

function validate() {
  const found: Partial<Record<FieldName, string>> = {};
  const sku = form.sku.trim();
  if (!sku) found.sku = REQUIRED;
  else if (
    products.value.some(
      (p) =>
        p.id !== props.product?.id && p.sku.toLowerCase() === sku.toLowerCase(),
    )
  )
    found.sku = "Ya existe un producto con este SKU.";
  if (!form.name.trim()) found.name = REQUIRED;
  if (!form.category) found.category = "Selecciona una categoría.";
  if (!props.product && !/^\d+$/.test(form.stock.trim()))
    found.stock = "Ingresa un número entero, mayor o igual a 0.";
  if (Number.isNaN(parseDecimal(form.cost))) found.cost = INVALID_NUMBER;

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

  // Principal image first.
  const urls = [
    ...images.value.filter((image) => image.id === principalId.value),
    ...images.value.filter((image) => image.id !== principalId.value),
  ].map((image) => image.url);

  // The parent navigates away on submit, so skip the discard prompt and keep
  // the saved previews alive.
  saved = true;
  emit(
    "submit",
    {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category,
      stock: Number(form.stock),
      description: form.description.trim(),
      cost: parseDecimal(form.cost),
      allowsBackToBack: form.allowsBackToBack,
      price: pricing.value.priceWithVat,
      image: urls[0] ?? null,
      images: urls,
    },
    newFiles,
  );
}
</script>

<template>
  <form ref="formEl" class="product-form" novalidate @submit.prevent="onSubmit">
    <NuxtLink to="/admin/products" class="product-form__back">
      ← Volver a Productos
    </NuxtLink>
    <h2 class="product-form__title">
      {{ product ? "Modificar producto" : "Agregar producto" }}
    </h2>
    <p class="product-form__subtitle">
      {{
        product
          ? "Actualiza la información del producto."
          : "Completa los datos para publicar un producto."
      }}
    </p>

    <section class="product-form__section">
      <h3 class="product-form__section-title">Datos del producto</h3>
      <div class="product-form__row">
        <AdminFormReadonlyField
          label="Código interno · automático"
          :value="product?.id ?? 'Se genera al guardar'"
        />
        <AdminFormTextField
          v-model="form.sku"
          :error="errors.sku"
          label="SKU / código externo"
          placeholder="Código del producto en origen"
        />
      </div>
      <div class="product-form__row">
        <AdminFormTextField
          v-model="form.name"
          :error="errors.name"
          label="Nombre del producto"
          placeholder="Nombre del producto"
        />
        <AdminFormSelect
          v-model="form.category"
          :error="errors.category"
          label="Categoría"
          placeholder="Seleccionar categoría"
          :options="categoryNames"
        />
      </div>
      <div class="product-form__row">
        <div v-if="product" class="product-form__stock">
          <AdminFormReadonlyField
            label="Existencias"
            :value="`${product.stock} unidades`"
          />
          <button
            type="button"
            class="product-form__button product-form__stock-button"
            @click="emit('editStock')"
          >
            Actualizar existencias
          </button>
        </div>
        <AdminFormTextField
          v-else
          v-model="form.stock"
          :error="errors.stock"
          label="Existencias"
          inputmode="numeric"
        />
        <AdminFormReadonlyField
          label="Estado · automático"
          :value="product?.status ?? 'Activo al guardar'"
        />
      </div>
      <AdminFormTextArea
        v-model="form.description"
        label="Descripción detallada"
        placeholder="Describe las características, el contenido y los detalles del producto."
      />
      <AdminFormCheckbox
        v-model="form.allowsBackToBack"
        label="Activar contra pedido"
      />
    </section>

    <section class="product-form__section">
      <h3 class="product-form__section-title">Costos y ganancia</h3>
      <p class="product-form__section-hint">
        Ingresa el costo en dólares. Los porcentajes provienen de la categoría.
      </p>
      <div class="product-form__row product-form__row--thirds">
        <AdminFormTextField
          v-model="form.cost"
          :error="errors.cost"
          label="Costo del producto (USD)"
          inputmode="decimal"
        />
        <AdminFormReadonlyField
          label="Importación (%)"
          :value="percentText(selectedCategory?.importPercent)"
        />
        <AdminFormReadonlyField
          label="Ganancia sobre el costo (%)"
          :value="percentText(selectedCategory?.profitPercent)"
        />
      </div>
    </section>

    <AdminProductsPriceSummary
      :import-cost="formatUsd(pricing.importCost)"
      :total-cost="formatUsd(pricing.totalCost)"
      :price-without-vat="formatUsd(pricing.priceWithoutVat)"
      :vat-rate="`${VAT_RATE * 100} %`"
      :price-with-vat="formatUsd(pricing.priceWithVat)"
      :price-colones="formatColones(pricing.priceColones)"
      :exchange-note="`Conversión fija: $1 USD = ₡${USD_TO_CRC}.`"
    />

    <section class="product-form__section product-form__section--images">
      <h3 class="product-form__section-title">Imágenes del producto</h3>
      <p class="product-form__section-hint">
        La imagen principal se mostrará en el catálogo.
      </p>
      <p v-if="!images.length" class="product-form__no-images">
        Todavía no has añadido imágenes.
      </p>
      <AdminProductsImageGallery
        v-else
        :images="images"
        :principal-id="principalId"
        @make-principal="principalId = $event"
        @remove="removeImage"
      />
      <input
        ref="fileInput"
        class="product-form__file-input"
        type="file"
        accept="image/*"
        multiple
        tabindex="-1"
        aria-hidden="true"
        @change="addImages"
      />
      <button
        type="button"
        class="product-form__button product-form__add-image"
        @click="fileInput?.click()"
      >
        Añadir imagen
      </button>
    </section>

    <div class="product-form__actions">
      <button
        type="submit"
        class="product-form__button product-form__button--primary"
      >
        {{ product ? "Guardar cambios" : "Guardar producto" }}
      </button>
      <NuxtLink
        to="/admin/products"
        class="product-form__button product-form__button--cancel"
      >
        Cancelar
      </NuxtLink>
    </div>
    <AdminConfirmDialog
      ref="discardDialog"
      title="¿Descartar los cambios?"
      confirm-label="Descartar cambios"
      cancel-label="Seguir editando"
    >
      <p>Tienes cambios sin guardar. Si sales, se perderán.</p>
    </AdminConfirmDialog>
  </form>
</template>

<style scoped>
.product-form {
  display: flex;
  flex-direction: column;
  gap: 28px;
  max-width: calc(1120px + 88px);
  margin: 0 auto;
  padding: 32px 44px 40px;
}

.product-form__back {
  align-self: flex-start;
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-purple);
  text-decoration: none;
}

.product-form__back:hover {
  text-decoration: underline;
}

.product-form__title {
  font-size: 36px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.product-form__subtitle {
  line-height: 1.4;
  color: var(--jogo-muted);
}

.product-form__section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.product-form__section-title {
  font-size: 22px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.product-form__section-hint {
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.product-form__row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-5);
}

.product-form__row--thirds {
  grid-template-columns: repeat(3, 1fr);
}

.product-form__section--images {
  gap: var(--space-4);
}

.product-form__section--images .product-form__section-hint {
  font-size: 14px;
}

.product-form__no-images {
  padding: var(--space-5);
  background-color: var(--jogo-surface);
  border-radius: var(--radius-lg);
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.product-form__file-input {
  display: none;
}

.product-form__actions {
  display: flex;
  gap: var(--space-4);
}

.product-form__button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-3);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-purple);
  text-decoration: none;
  cursor: pointer;
}

.product-form__button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.product-form__add-image {
  width: 220px;
}

.product-form__stock {
  display: flex;
  align-items: flex-end;
  gap: var(--space-3);
  min-width: 0;
}

.product-form__stock > :first-child {
  flex: 1;
}

.product-form__stock-button {
  flex: none;
  padding: 14px var(--space-4);
}

.product-form__button--primary {
  width: 240px;
  background-color: var(--jogo-purple);
  border-color: var(--jogo-purple);
  color: var(--jogo-white);
}

.product-form__button--cancel {
  width: 180px;
}

@media (max-width: 768px) {
  .product-form {
    padding: 28px 18px 40px;
  }

  .product-form__title {
    font-size: 30px;
  }

  .product-form__row,
  .product-form__row--thirds {
    grid-template-columns: 1fr;
  }

  .product-form__add-image,
  .product-form__button--primary,
  .product-form__button--cancel {
    width: 100%;
  }

  .product-form__actions,
  .product-form__stock {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
