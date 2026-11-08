<script lang="ts" setup>
import type { AdminProduct } from "~/data/adminProducts";

definePageMeta({
  layout: "admin",
  name: "AdminProductDetail",
  middleware: "admin",
});

const route = useRoute();
// Same shared list as the products page, so deactivating shows up there too.
const products = useAdminProducts();
await useAsyncData("admin-products", useAdminProductsLoader());
const { reactivate } = useAdminProductActions();

const product = computed(() =>
  products.value.find((p) => p.id === route.params.id),
);
const gallery = computed(
  () =>
    product.value?.images ??
    (product.value?.image ? [product.value.image] : []),
);
const pricing = computed(() =>
  product.value
    ? calculateProductPricing({
        cost: product.value.cost ?? 0,
        importPercent: product.value.importPercent ?? 0,
        profitPercent: product.value.profitPercent ?? 0,
      })
    : null,
);

const selectedImage = ref(0);
watch(
  () => route.params.id,
  () => {
    selectedImage.value = 0;
  },
);

const deactivateDialog = ref<{ open: (product: AdminProduct) => void } | null>(
  null,
);
const deleteDialog = ref<{ open: (product: AdminProduct) => void } | null>(
  null,
);
const deleteError = ref("");

// products with orders can only be deactivated, so the delete action is hidden for them
const api = useApi();
const { data: productOrders } = await useAsyncData(
  () => `product-orders-${route.params.id}`,
  () =>
    api<unknown[]>(
      `/orders/all/${encodeURIComponent(String(route.params.id))}`,
    ).catch(() => null),
);
const hasOrders = computed(() => (productOrders.value?.length ?? 0) > 0);

async function onDeleted() {
  await navigateTo("/admin/products");
}
const stockDialog = ref<{ open: (product: AdminProduct) => void } | null>(null);

const title = computed(() =>
  product.value?.platform
    ? `${product.value.name} (${product.value.platform})`
    : (product.value?.name ?? ""),
);
const costs = computed(() =>
  product.value
    ? [
        {
          label: "Costo del producto",
          value: formatUsd(product.value.cost ?? 0),
        },
        {
          label: "Importación",
          value: `${product.value.importPercent ?? 0} %`,
        },
        {
          label: "Ganancia sobre el costo",
          value: `${product.value.profitPercent ?? 0} %`,
        },
      ]
    : [],
);

const summary = computed(() =>
  pricing.value
    ? [
        {
          label: "Costo de importación",
          value: formatUsd(pricing.value.importCost),
        },
        {
          label: "Costo total del producto",
          value: formatUsd(pricing.value.totalCost),
        },
        {
          label: "Precio de venta sin IVA",
          value: formatUsd(pricing.value.priceWithoutVat),
        },
        { label: "IVA fijo", value: `${VAT_RATE * 100} %` },
        {
          label: "Precio final con IVA",
          value: formatUsd(pricing.value.priceWithVat),
        },
        {
          label: "Precio público en colones",
          value: formatColones(pricing.value.priceColones),
        },
      ]
    : [],
);
</script>

<template>
  <div class="product-detail">
    <NuxtLink :to="{ name: 'AdminProducts' }" class="product-detail__back">
      ← Volver a Productos
    </NuxtLink>
    <h2 class="product-detail__title">Detalle del producto</h2>

    <p v-if="!product" class="product-detail__not-found">
      No encontramos este producto.
    </p>

    <template v-else>
      <section class="product-detail__main">
        <div class="gallery">
          <div class="gallery__image">
            <img
              v-if="gallery[selectedImage]"
              :src="gallery[selectedImage]"
              :alt="product.name"
            />
          </div>
          <template v-if="gallery.length > 1">
            <ul class="gallery__thumbs">
              <li v-for="(src, index) in gallery" :key="src">
                <button
                  type="button"
                  class="gallery__thumb"
                  :class="{ 'gallery__thumb--active': index === selectedImage }"
                  :aria-label="`Ver imagen ${index + 1}`"
                  :aria-current="index === selectedImage"
                  @click="selectedImage = index"
                >
                  <img :src="src" alt="" />
                </button>
              </li>
            </ul>
            <p class="gallery__counter">
              {{ selectedImage + 1 }} / {{ gallery.length }}
            </p>
          </template>
        </div>

        <div class="info">
          <h3 class="info__name">{{ title }}</h3>
          <dl class="info__fields">
            <div class="info__field">
              <dt>Código interno</dt>
              <dd>{{ product.id }}</dd>
            </div>
            <div class="info__field">
              <dt>SKU / código externo</dt>
              <dd>{{ product.sku }}</dd>
            </div>
            <div class="info__field">
              <dt>Categoría</dt>
              <dd>{{ product.category }}</dd>
            </div>
            <div class="info__field">
              <dt>Estado</dt>
              <dd>{{ product.status }}</dd>
            </div>
            <div class="info__field">
              <dt>Existencias</dt>
              <dd class="info__stock">
                {{ product.stock }} unidades
                <button
                  type="button"
                  class="info__stock-button"
                  @click="stockDialog?.open(product)"
                >
                  Actualizar existencias
                </button>
              </dd>
            </div>
            <div class="info__field">
              <dt>Contra pedido</dt>
              <dd>
                {{ product.allowsBackToBack ? "Activado" : "Desactivado" }}
              </dd>
            </div>
          </dl>
          <p v-if="product.description" class="info__description">
            {{ product.description }}
          </p>
        </div>
      </section>

      <dl class="costs">
        <div v-for="cost in costs" :key="cost.label" class="costs__item">
          <dt>{{ cost.label }}</dt>
          <dd>{{ cost.value }}</dd>
        </div>
      </dl>

      <section class="summary" aria-labelledby="price-summary-title">
        <h3 id="price-summary-title" class="summary__title">
          Resumen del precio
        </h3>
        <p class="summary__note">
          Se actualiza automáticamente. Estos valores no se editan.
        </p>
        <dl class="summary__grid">
          <div v-for="item in summary" :key="item.label" class="summary__item">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>
        <p class="summary__note">
          Conversión fija: $1 USD = ₡{{ USD_TO_CRC }}.
        </p>
      </section>

      <p v-if="hasOrders" class="orders-note">
        Este producto tiene pedidos. Solo se puede desactivar.
      </p>
      <p v-if="deleteError" class="delete-error" role="alert">
        {{ deleteError }}
      </p>

      <div class="actions">
        <NuxtLink
          :to="`/admin/products/${product.id}/edit`"
          class="actions__primary"
        >
          Modificar producto
        </NuxtLink>
        <button
          v-if="product.status === 'Activo'"
          type="button"
          class="actions__secondary"
          @click="deactivateDialog?.open(product)"
        >
          Desactivar producto
        </button>
        <button
          v-else
          type="button"
          class="actions__secondary"
          @click="reactivate(product.id)"
        >
          Reactivar producto
        </button>
        <button
          v-if="!hasOrders"
          type="button"
          class="actions__secondary"
          @click="deleteDialog?.open(product)"
        >
          Eliminar producto
        </button>
      </div>
    </template>

    <AdminProductsDeactivateDialog ref="deactivateDialog" />
    <AdminProductsDeleteDialog
      ref="deleteDialog"
      @deleted="onDeleted"
      @failed="deleteError = $event"
    />
    <AdminProductsStockDialog ref="stockDialog" />
  </div>
</template>

<style scoped>
.orders-note {
  padding: var(--space-3);
  background-color: var(--jogo-surface);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--jogo-muted);
}

.delete-error {
  padding: var(--space-3);
  background-color: var(--color-danger-subtle);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--color-danger);
}

.product-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: calc(1120px + 88px);
  margin: 0 auto;
  padding: 32px 44px 48px;
}

.product-detail__back {
  align-self: flex-start;
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-purple);
  text-decoration: none;
}

.product-detail__back:hover {
  text-decoration: underline;
}

.product-detail__title {
  font-size: 36px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.product-detail__not-found {
  color: var(--jogo-muted);
}

a:focus-visible,
button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.product-detail__main {
  display: flex;
  gap: var(--space-6);
  align-items: flex-start;
}

/* Gallery */
.gallery {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  flex: 0 0 520px;
  max-width: 100%;
}

.gallery__image {
  height: 400px;
}

.gallery__image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.gallery__thumbs {
  display: flex;
  gap: var(--space-3);
  list-style: none;
}

.gallery__thumb {
  display: block;
  width: 104px;
  padding: 6px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  cursor: pointer;
}

.gallery__thumb--active {
  padding: 5px;
  border: 2px solid var(--jogo-purple);
}

.gallery__thumb img {
  display: block;
  width: 100%;
  height: 80px;
  object-fit: contain;
}

.gallery__counter {
  font-size: 13px;
  line-height: 1.4;
  text-align: center;
  color: var(--jogo-muted);
}

/* Info */
.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding-top: 0;
  line-height: 1.4;
}

.info__name {
  font-size: 26px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.info__fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.info__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.info__field dt {
  font-size: 13px;
  color: var(--jogo-muted);
}

.info__field dd {
  font-weight: var(--font-weight-medium);
  color: var(--jogo-text);
}

.info__stock {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.info__stock-button {
  padding: 6px var(--space-3);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: 14px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
  cursor: pointer;
}

.info__stock-button:hover {
  background-color: var(--jogo-lavender);
}

.info__description {
  color: var(--jogo-muted);
}

/* Entered costs */
.costs {
  display: flex;
  gap: var(--space-4);
  padding: 20px;
  background-color: var(--jogo-surface);
  line-height: 1.4;
}

.costs__item {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
}

.costs__item dt {
  font-size: 14px;
  color: var(--jogo-muted);
}

.costs__item dd {
  font-size: 18px;
  font-weight: var(--font-weight-medium);
  color: var(--jogo-text);
}

/* Calculated summary */
.summary {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  background-color: var(--jogo-surface);
  border-radius: 16px;
  line-height: 1.4;
}

.summary__title {
  font-size: 22px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.summary__note {
  font-size: 14px;
  color: var(--jogo-muted);
}

.summary__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
}

.summary__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  background-color: var(--jogo-white);
  border-radius: var(--radius-md);
}

.summary__item dt {
  font-size: 14px;
  color: var(--jogo-muted);
}

.summary__item dd {
  font-size: 20px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

/* Actions */
.actions {
  display: flex;
  gap: var(--space-4);
}

.actions__primary,
.actions__secondary {
  display: block;
  width: 240px;
  text-align: center;
  text-decoration: none;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  cursor: pointer;
}

.actions__primary {
  background-color: var(--jogo-purple);
  border: 1px solid var(--jogo-purple);
  color: var(--jogo-white);
}

.actions__secondary {
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  color: var(--jogo-purple);
}

@media (max-width: 768px) {
  .product-detail {
    padding: 28px 18px 40px;
  }

  .product-detail__title {
    font-size: 30px;
  }

  .product-detail__main {
    flex-direction: column;
    gap: var(--space-6);
    width: 100%;
  }

  .gallery {
    flex-basis: auto;
    width: 100%;
  }

  .gallery__image {
    height: 300px;
  }

  .gallery__thumb {
    width: 92px;
  }

  .gallery__thumb img {
    height: 68px;
  }

  .info {
    width: 100%;
  }

  .costs {
    flex-direction: column;
  }

  .summary {
    padding: 20px;
  }

  .summary__grid {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .summary__item {
    margin-bottom: 20px;
  }

  .summary__item:last-child {
    margin-bottom: 0;
  }

  .actions {
    flex-direction: column;
  }

  .actions__primary,
  .actions__secondary {
    width: 100%;
  }
}
</style>
