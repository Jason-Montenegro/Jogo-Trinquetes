<script lang="ts" setup>
definePageMeta({
  name: "Carrito",
  middleware: "client",
});

useHead({
  title: "Carrito · Jogo Trinquetes",
});

const { cart, fetchCart, updateQuantity, removeItem } = useCart();
await useAsyncData("cart-page", fetchCart);

const items = computed(() =>
  cart.value.items.map((item) => {
    const unitColones = toColones(item.unitPrice);
    return {
      ...item,
      unitColones,
      subtotalColones: Math.round(unitColones * item.quantity * 100) / 100,
    };
  }),
);
const isEmpty = computed(() => items.value.length === 0);
const busyCodes = ref<string[]>([]);
const errorMessage = ref("");

const isBusy = (code: string) => busyCodes.value.includes(code);

// one change at a time per product, so quick clicks do not race each other
async function change(code: string, action: () => Promise<unknown>) {
  if (isBusy(code)) return;
  busyCodes.value = [...busyCodes.value, code];
  errorMessage.value = "";
  try {
    await action();
  } catch (failure) {
    errorMessage.value = cartErrorMessage(failure);
    await fetchCart();
  } finally {
    busyCodes.value = busyCodes.value.filter((item) => item !== code);
  }
}

const decrease = (code: string, quantity: number) =>
  change(code, () => updateQuantity(code, quantity - 1));
const increase = (code: string, quantity: number) =>
  change(code, () => updateQuantity(code, quantity + 1));
const remove = (code: string) => change(code, () => removeItem(code));

const hasUnavailable = computed(() => cart.value.hasUnavailableItems);
const totalColones = computed(() => cartTotalColones(cart.value.items));
const unavailableNames = computed(() =>
  items.value.filter((item) => !item.available).map((item) => item.name),
);
</script>

<template>
  <div class="cart">
    <h1 class="cart__title">
      {{ hasUnavailable ? "Carrito · producto no disponible" : "Carrito" }}
    </h1>

    <template v-if="!isEmpty">
      <p v-if="hasUnavailable" class="cart__notice" role="status">
        {{ unavailableNames.join(", ") }}
        {{
          unavailableNames.length === 1
            ? "ya no está disponible"
            : "ya no están disponibles"
        }}. Quítalo del carrito para continuar.
      </p>
      <p
        v-if="errorMessage"
        class="cart__notice cart__notice--error"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <ul class="cart__list">
        <li v-for="item in items" :key="item.internalCode" class="item">
          <div class="item__image">
            <img v-if="item.image" :src="item.image" alt="" />
            <span v-else class="item__placeholder" aria-hidden="true" />
          </div>

          <div class="item__body">
            <NuxtLink
              :to="`/catalogo/${encodeURIComponent(item.internalCode)}`"
              class="item__name"
            >
              {{ item.name }}
            </NuxtLink>
            <p class="item__price">
              {{ formatCartPrice(item.unitColones) }} · IVA incluido
            </p>

            <template v-if="item.available">
              <div class="item__controls">
                <button
                  type="button"
                  class="qty-button"
                  :aria-label="`Quitar una unidad de ${item.name}`"
                  :disabled="isBusy(item.internalCode) || item.quantity <= 1"
                  @click="decrease(item.internalCode, item.quantity)"
                >
                  -
                </button>
                <span class="item__quantity" aria-live="polite">
                  {{ item.quantity }}
                </span>
                <button
                  type="button"
                  class="qty-button"
                  :aria-label="`Agregar una unidad de ${item.name}`"
                  :disabled="
                    isBusy(item.internalCode) ||
                    (item.maxQuantity !== null &&
                      item.quantity >= item.maxQuantity)
                  "
                  @click="increase(item.internalCode, item.quantity)"
                >
                  +
                </button>
                <button
                  type="button"
                  class="trash-button"
                  :aria-label="`Quitar ${item.name} del carrito`"
                  :disabled="isBusy(item.internalCode)"
                  @click="remove(item.internalCode)"
                >
                  <i class="fa-regular fa-trash-can" aria-hidden="true" />
                </button>
              </div>
              <p class="item__subtotal">
                Subtotal: {{ formatCartPrice(item.subtotalColones) }}
              </p>
              <p v-if="item.backorderQuantity > 0" class="item__backorder">
                {{ item.backorderQuantity }}
                {{ item.backorderQuantity === 1 ? "unidad" : "unidades" }}
                a contrapedido
              </p>
            </template>

            <template v-else>
              <button
                type="button"
                class="item__remove-link"
                :disabled="isBusy(item.internalCode)"
                @click="remove(item.internalCode)"
              >
                Quitar producto
              </button>
              <p class="item__hint">
                Revisa la disponibilidad antes de confirmar la compra.
              </p>
            </template>
          </div>
        </li>
      </ul>

      <section class="summary" aria-label="Resumen de compra">
        <p class="summary__total">
          Total · {{ formatCartPrice(totalColones) }}
        </p>
        <p class="summary__tax">IVA del 13 % incluido</p>
        <NuxtLink
          v-if="!hasUnavailable"
          to="/finalizar-compra"
          class="summary__primary"
        >
          Continuar compra
        </NuxtLink>
        <button
          v-else
          type="button"
          class="summary__primary"
          disabled
          title="Quita los productos no disponibles"
        >
          Continuar compra
        </button>
        <NuxtLink to="/catalogo" class="summary__secondary">
          Seguir comprando
        </NuxtLink>
      </section>
    </template>

    <section v-else class="empty">
      <h2 class="empty__title">Tu carrito está vacío</h2>
      <p>Explora el catálogo y elige tu próximo juego o colección.</p>
      <NuxtLink to="/catalogo" class="empty__button">Ver catálogo</NuxtLink>
    </section>
  </div>
</template>

<style scoped>
.cart {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(100% - 2 * 80px, 1280px);
  margin: 0 auto;
  padding: 48px 0 56px;
  color: var(--jogo-text);
  line-height: 1.4;
}

.cart__title {
  font-size: 36px;
  font-weight: var(--font-weight-semibold);
}

.cart__notice {
  padding: 14px 16px;
  border-radius: 8px;
  background-color: var(--jogo-surface);
  color: var(--jogo-purple);
  font-size: 14px;
}

.cart__notice--error {
  background-color: var(--color-danger-subtle);
  color: var(--color-danger);
}

.cart__list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  list-style: none;
}

.item {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  padding: 24px;
  border: 1px solid var(--jogo-border);
  border-radius: 10px;
  background-color: var(--jogo-white);
}

.item__image {
  flex-shrink: 0;
  width: 116px;
  height: 116px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.item__image img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.item__placeholder {
  width: 100%;
  height: 100%;
  border-radius: 6px;
  background-color: var(--jogo-surface);
}

.item__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.item__name {
  font-size: 18px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
  text-decoration: none;
}

.item__name:hover {
  text-decoration: underline;
}

.item__price,
.item__hint {
  font-size: 14px;
  color: var(--jogo-text);
}

.item__hint {
  color: var(--jogo-muted);
}

.item__controls {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 4px;
}

.item__quantity {
  min-width: 24px;
  text-align: center;
  color: var(--jogo-purple);
  font-size: 16px;
}

.qty-button,
.trash-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: none;
  color: var(--jogo-purple);
  font-size: 18px;
  cursor: pointer;
}

.trash-button {
  border-color: var(--jogo-border);
  background-color: var(--jogo-white);
}

.qty-button:disabled,
.trash-button:disabled,
.item__remove-link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.qty-button:focus-visible,
.trash-button:focus-visible,
.item__remove-link:focus-visible,
.summary__secondary:focus-visible,
.item__name:focus-visible,
.empty__button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.item__backorder {
  font-size: 14px;
  color: var(--jogo-muted);
}

.item__subtotal {
  font-size: 16px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.item__remove-link {
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: none;
  color: var(--jogo-purple);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.summary {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(100%, 440px);
  padding: 24px;
  border: 1px solid var(--jogo-border);
  border-radius: 10px;
  background-color: var(--jogo-white);
}

.summary__total {
  font-size: 24px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.summary__tax {
  font-size: 13px;
  color: var(--jogo-muted);
}

.summary__primary {
  margin-top: 8px;
  padding: 14px;
  border: 0;
  border-radius: 8px;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font-weight: var(--font-weight-semibold);
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.summary__primary:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.summary__secondary {
  align-self: center;
  color: var(--jogo-purple);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.summary__secondary:hover {
  text-decoration: underline;
}

.empty {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(100%, 440px);
  padding: 24px;
  border: 1px solid var(--jogo-border);
  border-radius: 10px;
  background-color: var(--jogo-white);
}

.empty__title {
  font-size: 20px;
  font-weight: var(--font-weight-semibold);
}

.empty__button {
  padding: 14px;
  border-radius: 8px;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font-weight: var(--font-weight-semibold);
  text-align: center;
  text-decoration: none;
}

@media (max-width: 768px) {
  .cart {
    width: auto;
    margin-inline: 18px;
    padding-top: 28px;
  }

  .cart__title {
    font-size: 28px;
  }

  .item {
    gap: 16px;
    padding: 16px;
  }

  .item__image {
    width: 84px;
    height: 84px;
  }

  .summary,
  .empty {
    width: 100%;
  }
}
</style>
