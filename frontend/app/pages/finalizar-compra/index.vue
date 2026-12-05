<script lang="ts" setup>
import type { ApiDiscount, ApiLocation } from "~/utils/apiCheckout";
import {
  cartTotalsWithDiscount,
  checkoutErrorMessage,
} from "~/utils/apiCheckout";
import { formatCartPrice, toColones } from "~/utils/apiCart";

definePageMeta({
  name: "Finalizar compra",
  middleware: "client",
});

useHead({
  title: "Finalizar compra · Jogo Trinquetes",
});

const api = useApi();
const auth = useAuthActions();
const { cart, fetchCart } = useCart();

const { data: account } = await useAsyncData("checkout-account", () =>
  auth.getAccount(),
);
const { data: locations } = await useAsyncData("checkout-locations", () =>
  api<ApiLocation[]>("/checkout/locations"),
);
const { data: discountInfo } = await useAsyncData("checkout-discount", () =>
  api<ApiDiscount>("/checkout/discount"),
);
await useAsyncData("checkout-cart", fetchCart);

const client = computed(() => account.value?.account ?? null);
const phone = computed(() => {
  const digits = client.value?.phoneNumber ?? "";
  return digits.length === 8
    ? `${digits.slice(0, 4)}-${digits.slice(4)}`
    : digits;
});

// the address is chosen in order: province, canton, district
const provinceName = ref("");
const cantonName = ref("");
const districtName = ref("");
const details = ref("");
const submitting = ref(false);
const errorMessage = ref("");

const provinces = computed(() => locations.value ?? []);
const cantons = computed(
  () =>
    provinces.value.find((p) => p.name === provinceName.value)?.cantons ?? [],
);
const districts = computed(
  () => cantons.value.find((c) => c.name === cantonName.value)?.districts ?? [],
);

watch(provinceName, () => {
  cantonName.value = "";
  districtName.value = "";
});
watch(cantonName, () => {
  districtName.value = "";
});

// the cart is what gets bought, so the page shows exactly what the cart has
const items = computed(() =>
  cart.value.items.map((item) => ({
    ...item,
    unitColones: toColones(item.unitPrice),
    subtotalColones:
      Math.round(toColones(item.unitPrice) * item.quantity * 100) / 100,
  })),
);
// frequent clients get their discount on every order
const discountPercentage = computed(
  () => discountInfo.value?.discountPercentage ?? 0,
);
const totals = computed(() =>
  cartTotalsWithDiscount(cart.value.items, discountPercentage.value),
);
const isEmpty = computed(() => items.value.length === 0);
const hasUnavailable = computed(() => cart.value.hasUnavailableItems);
const canSubmit = computed(
  () =>
    !isEmpty.value &&
    !hasUnavailable.value &&
    !submitting.value &&
    cantonName.value !== "" &&
    districtName.value !== "" &&
    details.value.trim() !== "",
);

async function confirmPurchase() {
  if (!canSubmit.value) return;
  submitting.value = true;
  errorMessage.value = "";
  try {
    const order = await api<{ trackingNumber: string }>("/checkout/orders", {
      method: "POST",
      body: {
        canton: cantonName.value,
        district: districtName.value,
        details: details.value.trim(),
      },
    });
    await fetchCart();
    await navigateTo(
      `/compra-confirmada/${encodeURIComponent(order.trackingNumber)}`,
    );
  } catch (failure) {
    errorMessage.value = checkoutErrorMessage(failure);
    await fetchCart();
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="checkout">
    <h1 class="checkout__title">Finalizar compra</h1>

    <p v-if="isEmpty" class="notice">
      Tu carrito está vacío. <NuxtLink to="/catalogo">Ver catálogo</NuxtLink>
    </p>
    <p v-else-if="hasUnavailable" class="notice notice--error">
      Hay productos que ya no están disponibles.
      <NuxtLink to="/carrito">Revisa tu carrito</NuxtLink> para continuar.
    </p>

    <div class="checkout__grid">
      <form class="card" @submit.prevent="confirmPurchase">
        <section>
          <h2 class="card__heading">Datos del cliente</h2>
          <p v-if="client">
            {{ client.fullName }}<br />
            {{ client.email }} · {{ phone }}
          </p>
        </section>

        <section>
          <h2 class="card__heading">Dirección de entrega</h2>

          <label class="field">
            <span>Provincia</span>
            <select v-model="provinceName">
              <option value="" disabled>Selecciona una provincia</option>
              <option
                v-for="province in provinces"
                :key="province.name"
                :value="province.name"
              >
                {{ province.name }}
              </option>
            </select>
          </label>

          <label class="field">
            <span>Cantón</span>
            <select v-model="cantonName" :disabled="!provinceName">
              <option value="" disabled>Selecciona un cantón</option>
              <option
                v-for="canton in cantons"
                :key="canton.name"
                :value="canton.name"
              >
                {{ canton.name }}
              </option>
            </select>
          </label>

          <label class="field">
            <span>Distrito</span>
            <select v-model="districtName" :disabled="!cantonName">
              <option value="" disabled>Selecciona un distrito</option>
              <option
                v-for="district in districts"
                :key="district"
                :value="district"
              >
                {{ district }}
              </option>
            </select>
          </label>

          <label class="field">
            <span>Señas exactas</span>
            <textarea
              v-model="details"
              rows="4"
              maxlength="255"
              placeholder="Ej.: 200 m al norte de la plaza, casa 12."
            />
          </label>
        </section>
      </form>

      <aside class="card" aria-label="Tu pedido">
        <h2 class="card__heading">Tu pedido</h2>
        <p class="muted">
          {{ items.length }} {{ items.length === 1 ? "producto" : "productos" }}
        </p>

        <ul class="lines">
          <li v-for="item in items" :key="item.internalCode" class="line">
            <img
              v-if="item.image"
              :src="item.image"
              alt=""
              class="line__image"
            />
            <span
              v-else
              class="line__image line__image--empty"
              aria-hidden="true"
            />
            <div class="line__body">
              <span class="line__name">{{ item.name }}</span>
              <span class="muted"
                >{{ item.quantity }}
                {{ item.quantity === 1 ? "unidad" : "unidades" }}</span
              >
            </div>
            <span class="line__price">{{
              formatCartPrice(item.subtotalColones)
            }}</span>
          </li>
        </ul>

        <div class="row">
          <span class="muted">Productos</span>
          <span>{{ formatCartPrice(totals.subtotal) }}</span>
        </div>
        <div v-if="discountPercentage > 0" class="row row--discount">
          <span>Descuento cliente frecuente ({{ discountPercentage }} %)</span>
          <span>−{{ formatCartPrice(totals.discount) }}</span>
        </div>
        <div class="row">
          <span class="muted">IVA del 13 %</span>
          <span><strong>Incluido</strong></span>
        </div>
        <div class="row row--total">
          <span>Total</span>
          <span class="total">{{ formatCartPrice(totals.total) }}</span>
        </div>
        <p v-if="discountPercentage > 0" class="discount-note">
          Como cliente frecuente, tienes un {{ discountPercentage }} % de
          descuento en todos tus pedidos.
        </p>

        <div class="simulated">
          <p class="simulated__title">Pago simulado</p>
          <p class="simulated__text">No se realizará un cobro real.</p>
        </div>

        <p v-if="errorMessage" class="notice notice--error" role="alert">
          {{ errorMessage }}
        </p>

        <button
          type="button"
          class="submit"
          :disabled="!canSubmit"
          @click="confirmPurchase"
        >
          {{ submitting ? "Procesando…" : "Simular pago y confirmar compra" }}
        </button>
        <p class="muted small">Método registrado: Tarjeta</p>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.checkout {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(100% - 2 * 80px, 1280px);
  margin: 0 auto;
  padding: 48px 0 56px;
  color: var(--jogo-text);
  line-height: 1.4;
}

.checkout__title {
  font-size: 36px;
  font-weight: var(--font-weight-semibold);
}

.checkout__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  border: 1px solid var(--jogo-border);
  border-radius: 10px;
  background-color: var(--jogo-white);
}

.card__heading {
  font-size: 20px;
  font-weight: var(--font-weight-semibold);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 14px;
  color: var(--jogo-muted);
}

.field select,
.field textarea {
  padding: 12px 14px;
  border: 1px solid var(--jogo-border);
  border-radius: 6px;
  font: inherit;
  color: var(--jogo-text);
  background-color: var(--jogo-white);
}

.field select:disabled {
  background-color: var(--jogo-surface);
}

.muted {
  color: var(--jogo-muted);
  font-size: 14px;
}

.small {
  font-size: 13px;
  text-align: center;
}

.notice {
  padding: 14px 16px;
  border-radius: 8px;
  background-color: var(--jogo-surface);
  color: var(--jogo-purple);
  font-size: 14px;
}

.notice a {
  color: inherit;
  font-weight: var(--font-weight-semibold);
}

.notice--error {
  background-color: var(--color-danger-subtle);
  color: var(--color-danger);
}

.lines {
  display: flex;
  flex-direction: column;
  list-style: none;
}

.line {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--jogo-border);
}

.line__image {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  object-fit: contain;
}

.line__image--empty {
  background-color: var(--jogo-surface);
  border-radius: 4px;
}

.line__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.line__name {
  font-weight: var(--font-weight-semibold);
}

.line__price {
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
}

.row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}

.row--discount {
  color: var(--color-success);
  font-weight: var(--font-weight-semibold);
}

.discount-note {
  padding: 10px 14px;
  border-radius: 8px;
  background-color: var(--jogo-surface);
  color: var(--jogo-purple);
  font-size: 13px;
}

.row--total {
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid var(--jogo-border);
  font-size: 16px;
  font-weight: var(--font-weight-semibold);
}

.total {
  font-size: 24px;
  color: var(--jogo-purple);
}

.simulated {
  padding: 12px 14px;
  border-radius: 8px;
  background-color: var(--jogo-surface);
}

.simulated__title {
  font-size: 14px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.simulated__text {
  font-size: 13px;
  color: var(--jogo-muted);
}

.submit {
  padding: 14px;
  border: 0;
  border-radius: 8px;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.checkout :focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .checkout {
    width: auto;
    margin-inline: 18px;
    padding-top: 28px;
  }

  .checkout__title {
    font-size: 28px;
  }

  .checkout__grid {
    grid-template-columns: 1fr;
  }
}
</style>
