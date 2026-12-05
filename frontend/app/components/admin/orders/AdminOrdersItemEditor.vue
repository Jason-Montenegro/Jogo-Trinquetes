<script setup lang="ts">
import type { ApiAdminOrderItem, OrderAddition } from "~/utils/apiAdminOrders";
import type { ApiPage, ApiPublicProduct } from "~/utils/apiProducts";

const props = defineProps<{ items: ApiAdminOrderItem[]; disabled: boolean }>();
const quantities = defineModel<Record<number, number | string>>("quantities", {
  required: true,
});
const additions = defineModel<OrderAddition[]>("additions", { required: true });
const api = useApi();
const search = ref("");
const results = ref<ApiPublicProduct[]>([]);
const searched = ref(false);
const loading = ref(false);
const error = ref("");

function isIncluded(code: string) {
  return (
    props.items.some(
      (item) => !item.productDeleted && item.internalCode === code,
    ) || additions.value.some((item) => item.product.internalCode === code)
  );
}

async function findProducts() {
  const term = search.value.trim();
  if (!term || loading.value) return;
  results.value = [];
  loading.value = true;
  searched.value = true;
  error.value = "";
  try {
    if (/^[a-z0-9]+(?:-[a-z0-9]+)+$/i.test(term)) {
      const product = await api<ApiPublicProduct>(
        `/products/${encodeURIComponent(term.toUpperCase())}`,
      );
      results.value = [product];
    } else {
      const response = await api<ApiPage<ApiPublicProduct>>("/products", {
        query: { search: term, pageSize: 6, sort: "name", order: "asc" },
      });
      results.value = response.items;
    }
  } catch (failure) {
    if ((failure as { statusCode?: number }).statusCode !== 404)
      error.value = "No se pudieron buscar los productos. Intentá de nuevo.";
  } finally {
    loading.value = false;
  }
}

function add(product: ApiPublicProduct) {
  if (isIncluded(product.internalCode)) return;
  additions.value = [...additions.value, { product, quantity: 1 }];
  search.value = "";
  results.value = [];
  searched.value = false;
}

function removeAddition(code: string) {
  additions.value = additions.value.filter(
    (item) => item.product.internalCode !== code,
  );
}
</script>

<template>
  <section class="item-editor" aria-labelledby="order-edit-items">
    <header class="item-editor__header">
      <h3 id="order-edit-items">Productos del pedido</h3>
      <p>Ajustá las cantidades o agregá productos del catálogo.</p>
    </header>

    <fieldset class="item-editor__fields" :disabled="disabled">
      <ul class="item-editor__list">
        <li
          v-for="item in items"
          :key="item.id"
          class="item-line"
          :class="{ 'item-line--removed': quantities[item.id] === 0 }"
        >
          <AdminOrdersThumbnail class="item-line__image" :src="item.image" />
          <div class="item-line__description">
            <p class="item-line__name">{{ item.name }}</p>
            <p class="item-line__note">
              {{
                item.productDeleted ? "Producto eliminado" : item.internalCode
              }}
              · {{ formatPrice(toColones(item.unitPrice)) }} por unidad
            </p>
            <p
              v-if="item.addedUnitPrice !== item.unitPrice"
              class="item-line__note"
            >
              Unidades nuevas a
              {{ formatPrice(toColones(item.addedUnitPrice)) }} (precio actual)
            </p>
          </div>
          <div class="item-line__controls">
            <template v-if="quantities[item.id] === 0">
              <span class="item-line__state">Por quitar</span>
              <button
                class="item-line__action"
                type="button"
                :aria-label="`Restaurar ${item.name}`"
                @click="quantities[item.id] = item.quantity"
              >
                Restaurar
              </button>
            </template>
            <template v-else>
              <input
                v-model.number="quantities[item.id]"
                class="item-line__quantity"
                type="number"
                inputmode="numeric"
                min="1"
                :max="item.productDeleted ? item.quantity : undefined"
                :aria-label="`Cantidad de ${item.name}`"
              />
              <button
                class="item-line__action item-line__action--remove"
                type="button"
                :aria-label="`Quitar ${item.name}`"
                @click="quantities[item.id] = 0"
              >
                Quitar
              </button>
            </template>
          </div>
        </li>
        <li
          v-for="item in additions"
          :key="item.product.internalCode"
          class="item-line"
        >
          <AdminOrdersThumbnail
            class="item-line__image"
            :src="item.product.primaryImage?.url"
          />
          <div class="item-line__description">
            <p class="item-line__name">{{ item.product.name }}</p>
            <p class="item-line__note">
              {{ item.product.internalCode }} ·
              {{ formatPrice(toColones(item.product.pricing.price)) }} por
              unidad
            </p>
          </div>
          <div class="item-line__controls">
            <input
              v-model.number="item.quantity"
              class="item-line__quantity"
              type="number"
              inputmode="numeric"
              min="1"
              :max="
                item.product.allowsBackToBack
                  ? undefined
                  : item.product.availableQuantity
              "
              :aria-label="`Cantidad de ${item.product.name}`"
            />
            <button
              class="item-line__action item-line__action--remove"
              type="button"
              :aria-label="`Quitar ${item.product.name}`"
              @click="removeAddition(item.product.internalCode)"
            >
              Quitar
            </button>
          </div>
        </li>
      </ul>

      <form class="item-editor__search" @submit.prevent="findProducts">
        <AdminSearchField
          v-model="search"
          label="Buscar producto por nombre o código interno"
          placeholder="Buscar por nombre o código interno"
        />
        <AdminButton
          variant="light"
          type="submit"
          class="item-editor__search-button"
          :disabled="!search.trim() || loading"
        >
          {{ loading ? "Buscando…" : "Buscar" }}
        </AdminButton>
      </form>
      <p v-if="error" class="item-editor__error" role="alert">{{ error }}</p>
      <p
        v-else-if="searched && !loading && !results.length"
        class="item-editor__empty"
        role="status"
      >
        No encontramos productos con esa búsqueda.
      </p>
      <ul
        v-else-if="results.length"
        class="item-editor__results"
        aria-label="Resultados de búsqueda"
      >
        <li
          v-for="product in results"
          :key="product.internalCode"
          class="item-line"
        >
          <AdminOrdersThumbnail
            class="item-line__image"
            :src="product.primaryImage?.url"
          />
          <div class="item-line__description">
            <p class="item-line__name">{{ product.name }}</p>
            <p class="item-line__note">
              {{ product.internalCode }} ·
              {{ formatPrice(toColones(product.pricing.price)) }}
            </p>
          </div>
          <AdminButton
            variant="light"
            class="item-editor__search-button"
            :disabled="
              isIncluded(product.internalCode) ||
              (!product.availableQuantity && !product.allowsBackToBack)
            "
            @click="add(product)"
          >
            {{
              isIncluded(product.internalCode)
                ? "En el pedido"
                : !product.availableQuantity && !product.allowsBackToBack
                  ? "Sin existencias"
                  : "Agregar"
            }}
          </AdminButton>
        </li>
      </ul>
    </fieldset>
  </section>
</template>

<style scoped>
.item-editor {
  min-width: 0;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  background: var(--jogo-white);
}
.item-editor__header {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-5);
  border-bottom: 1px solid var(--jogo-border);
}
.item-editor__header h3 {
  color: var(--jogo-ink-purple);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}
.item-editor__header p,
.item-editor__empty {
  color: var(--jogo-muted);
  font-size: var(--font-size-sm);
}
.item-editor__fields {
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.item-editor__list,
.item-editor__results {
  margin: 0;
  padding: 0;
  list-style: none;
}
.item-line {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-5);
  min-width: 0;
}
.item-line + .item-line {
  border-top: 1px solid var(--jogo-border);
}
.item-line--removed {
  background: var(--jogo-surface);
}
.item-line__image {
  width: 48px;
  height: 48px;
}
.item-line__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
  overflow-wrap: anywhere;
}
.item-line__note,
.item-line__state {
  color: var(--jogo-muted);
  font-size: var(--font-size-xs);
  overflow-wrap: anywhere;
}
.item-line__controls {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.item-line__quantity {
  width: 4.5rem;
  min-height: 40px;
  padding: 6px var(--space-2);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  background: var(--jogo-white);
  color: var(--jogo-text);
  font: inherit;
  font-size: var(--font-size-sm);
}
.item-line__action {
  min-height: 40px;
  padding: var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--jogo-purple);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}
.item-line__action--remove {
  color: var(--color-danger);
}
.item-line__action:hover {
  background: var(--jogo-lavender);
}
.item-line__action--remove:hover {
  background: var(--color-danger-subtle);
}
.item-line__quantity:focus-visible,
.item-line__action:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
.item-editor__search {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  border-top: 1px solid var(--jogo-border);
  background: var(--jogo-surface);
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
}
.item-editor__search-button {
  border: 1px solid var(--jogo-border);
  font-size: var(--font-size-sm);
}
.item-editor__search-button:not(:disabled):hover {
  background: var(--jogo-lavender);
}
.item-editor__results {
  border-top: 1px solid var(--jogo-border);
}
.item-editor__empty,
.item-editor__error {
  padding: var(--space-4) var(--space-5);
}
.item-editor__error {
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}
@media (max-width: 600px) {
  .item-editor__header,
  .item-editor__search,
  .item-line {
    padding-inline: var(--space-4);
  }
  .item-line {
    grid-template-columns: 48px minmax(0, 1fr);
  }
  .item-line__controls,
  .item-line > .item-editor__search-button {
    grid-column: 2;
    justify-self: start;
  }
}
@media (max-width: 400px) {
  .item-editor__search {
    grid-template-columns: 1fr;
  }
}
</style>
