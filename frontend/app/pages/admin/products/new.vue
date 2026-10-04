<script lang="ts" setup>
import { ADMIN_PRODUCT_CATEGORIES } from "~/data/adminProducts";

definePageMeta({
  layout: "admin",
  name: "AdminProductsNew",
});

const form = reactive({
  sku: "",
  name: "",
  category: "",
  stock: "0",
  description: "",
  cost: "0.00",
  importPercent: "0",
  profitPercent: "0",
});
</script>

<template>
  <form class="product-form" @submit.prevent>
    <NuxtLink to="/admin/products" class="product-form__back">
      ← Volver a Productos
    </NuxtLink>
    <h2 class="product-form__title">Agregar producto</h2>
    <p class="product-form__subtitle">
      Completa los datos para publicar un producto.
    </p>

    <section class="product-form__section">
      <h3 class="product-form__section-title">Datos del producto</h3>
      <div class="product-form__row">
        <AdminFormReadonlyField
          label="Código interno · automático"
          value="Se genera al guardar"
        />
        <AdminFormTextField
          v-model="form.sku"
          label="SKU / código externo"
          placeholder="Código del producto en origen"
        />
      </div>
      <div class="product-form__row">
        <AdminFormTextField
          v-model="form.name"
          label="Nombre del producto"
          placeholder="Nombre del producto"
        />
        <AdminFormSelect
          v-model="form.category"
          label="Categoría"
          placeholder="Seleccionar categoría"
          :options="ADMIN_PRODUCT_CATEGORIES"
        />
      </div>
      <div class="product-form__row">
        <AdminFormTextField
          v-model="form.stock"
          label="Existencias"
          inputmode="numeric"
        />
        <AdminFormReadonlyField
          label="Estado · automático"
          value="Activo al guardar"
        />
      </div>
      <AdminFormTextArea
        v-model="form.description"
        label="Descripción detallada"
        placeholder="Describe las características, el contenido y los detalles del producto."
      />
    </section>

    <section class="product-form__section">
      <h3 class="product-form__section-title">Costos y ganancia</h3>
      <p class="product-form__section-hint">
        Ingresa los costos en dólares y los porcentajes. El precio de venta se
        calcula automáticamente.
      </p>
      <div class="product-form__row product-form__row--thirds">
        <AdminFormTextField
          v-model="form.cost"
          label="Costo del producto (USD)"
          inputmode="decimal"
        />
        <AdminFormTextField
          v-model="form.importPercent"
          label="Importación (%)"
          inputmode="decimal"
        />
        <AdminFormTextField
          v-model="form.profitPercent"
          label="Ganancia sobre el costo (%)"
          inputmode="decimal"
        />
      </div>
    </section>

    <AdminProductsPriceSummary
      import-cost="$0.00 USD"
      total-cost="$0.00 USD"
      price-without-vat="$0.00 USD"
      vat-rate="13 %"
      price-with-vat="$0.00 USD"
      price-colones="₡0,00"
      exchange-note="Conversión fija: $1 USD = ₡460."
    />

    <section class="product-form__section product-form__section--images">
      <h3 class="product-form__section-title">Imágenes del producto</h3>
      <p class="product-form__section-hint">
        La imagen principal se mostrará en el catálogo.
      </p>
      <p class="product-form__no-images">Todavía no has añadido imágenes.</p>
      <button
        type="button"
        class="product-form__button product-form__add-image"
      >
        Añadir imagen
      </button>
    </section>

    <div class="product-form__actions">
      <button
        type="submit"
        class="product-form__button product-form__button--primary"
      >
        Guardar producto
      </button>
      <NuxtLink
        to="/admin/products"
        class="product-form__button product-form__button--cancel"
      >
        Cancelar
      </NuxtLink>
    </div>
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

  .product-form__actions {
    flex-direction: column;
  }
}
</style>
