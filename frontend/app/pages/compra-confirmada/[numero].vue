<script lang="ts" setup>
import type { ApiOrder } from "~/utils/apiCheckout";
import {
  CANCELLABLE_ORDER_STATUSES,
  cancelOrderErrorMessage,
} from "~/utils/apiCheckout";
import { formatCartPrice, toColones } from "~/utils/apiCart";

definePageMeta({
  name: "Compra confirmada",
  middleware: "client",
});

const route = useRoute();
const number = computed(() => String(route.params.numero));
const api = useApi();

const {
  data: order,
  error,
  refresh,
} = await useAsyncData(
  () => `order-${number.value}`,
  () => api<ApiOrder>(`/checkout/orders/${encodeURIComponent(number.value)}`),
);

useHead({
  title: () => `Compra ${number.value} · Jogo Trinquetes`,
});

// same conversion and rounding as the cart and checkout pages
const items = computed(() =>
  (order.value?.items ?? []).map((item) => ({
    ...item,
    subtotalColones:
      Math.round(toColones(item.unitPrice) * item.quantity * 100) / 100,
  })),
);
const totalColones = computed(
  () =>
    Math.round(
      items.value.reduce((sum, item) => sum + item.subtotalColones, 0) * 100,
    ) / 100,
);
// the item prices are after the discount; the list prices give what it saved
const subtotalColones = computed(
  () =>
    Math.round(
      items.value.reduce(
        (sum, item) =>
          sum + toColones(item.listUnitPrice ?? item.unitPrice) * item.quantity,
        0,
      ) * 100,
    ) / 100,
);
const discountColones = computed(
  () => Math.round((subtotalColones.value - totalColones.value) * 100) / 100,
);
const discountPercentage = computed(() => order.value?.discountPercentage ?? 0);
const hasBackorder = computed(() => items.value.some((item) => item.backorder));
const itemCount = computed(() =>
  items.value.reduce((sum, item) => sum + item.quantity, 0),
);
// cancelling: only while the order is pending or in process
const confirmDialog = ref<{ ask: () => Promise<boolean> } | null>(null);
const cancelling = ref(false);
const cancelError = ref<string | null>(null);
const cancelled = ref(false);
const canCancel = computed(
  () =>
    !!order.value && CANCELLABLE_ORDER_STATUSES.includes(order.value.status),
);
const isCancelled = computed(() => order.value?.status === "Cancelado");

async function cancelOrder() {
  if (!(await confirmDialog.value?.ask())) return;
  cancelError.value = null;
  cancelling.value = true;
  try {
    order.value = await api<ApiOrder>(
      `/checkout/orders/${encodeURIComponent(number.value)}/cancel`,
      { method: "POST" },
    );
    cancelled.value = true;
  } catch (failure) {
    cancelError.value = cancelOrderErrorMessage(failure);
    // the status may have changed meanwhile (for example, it was shipped)
    await refresh();
  } finally {
    cancelling.value = false;
  }
}

const STATUS_LABELS: Record<string, string> = {
  Pendiente: "Pendiente",
  "En proceso": "En proceso",
  Enviado: "Enviado",
  Entregado: "Entregado",
  Cancelado: "Cancelado",
};
</script>

<template>
  <div class="confirmed">
    <div v-if="error || !order" class="not-found">
      <h1>No encontramos este pedido</h1>
      <p>Revisa el número del pedido o vuelve a la tienda.</p>
      <NuxtLink to="/" class="home-button">Volver a la tienda</NuxtLink>
    </div>

    <template v-else>
      <div v-if="isCancelled" class="hero">
        <span class="hero__check hero__check--cancelled" aria-hidden="true">
          <i class="fa-solid fa-xmark" />
        </span>
        <h1 class="hero__title">Pedido cancelado</h1>
        <p class="hero__text" :role="cancelled ? 'status' : undefined">
          {{
            cancelled
              ? "Cancelaste este pedido. No se enviará."
              : "Este pedido fue cancelado y no se enviará."
          }}
        </p>
      </div>
      <div v-else class="hero">
        <span class="hero__check" aria-hidden="true">
          <i class="fa-solid fa-check" />
        </span>
        <h1 class="hero__title">¡Gracias por tu compra!</h1>
        <p class="hero__text">Tu pedido fue creado correctamente.</p>
      </div>

      <div class="grid">
        <section class="card">
          <header class="card__header">
            <h2 class="card__heading">Pedido {{ order.trackingNumber }}</h2>
            <span class="badge">{{
              STATUS_LABELS[order.status] ?? order.status
            }}</span>
          </header>
          <p class="muted">
            {{ itemCount }} {{ itemCount === 1 ? "producto" : "productos" }}
          </p>

          <ul class="lines">
            <li
              v-for="(item, index) in items"
              :key="`${item.internalCode}-${index}`"
              class="line"
            >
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
                <span class="muted">
                  {{ item.quantity }}
                  {{ item.quantity === 1 ? "unidad" : "unidades" }}
                  <template v-if="item.backorder"> · a contrapedido</template>
                </span>
              </div>
              <span class="line__price">{{
                formatCartPrice(item.subtotalColones)
              }}</span>
            </li>
          </ul>
          <p v-if="hasBackorder" class="muted small">
            Las unidades a contrapedido se entregan cuando lleguen al
            inventario.
          </p>
        </section>

        <aside class="side">
          <section class="card">
            <h2 class="card__heading">Resumen del pedido</h2>
            <div class="row">
              <span class="muted">Productos</span>
              <span>{{ formatCartPrice(subtotalColones) }}</span>
            </div>
            <div v-if="discountPercentage > 0" class="row row--discount">
              <span
                >Descuento cliente frecuente ({{ discountPercentage }} %)</span
              >
              <span>−{{ formatCartPrice(discountColones) }}</span>
            </div>
            <div class="row">
              <span class="muted">IVA del 13 %</span>
              <span><strong>Incluido</strong></span>
            </div>
            <div class="row row--total">
              <span>Total pagado</span>
              <span class="total">{{ formatCartPrice(totalColones) }}</span>
            </div>
            <p class="muted small">Pago simulado completado</p>
          </section>

          <section class="card">
            <h2 class="card__label">Dirección de entrega</h2>
            <p>
              {{ order.delivery.canton }} · {{ order.delivery.district }}<br />
              {{ order.delivery.details }}
            </p>
          </section>

          <section v-if="canCancel" class="card">
            <h2 class="card__label">¿Cambiaste de opinión?</h2>
            <p class="muted small">
              Puedes cancelar el pedido mientras esté pendiente o en proceso.
              Una vez enviado ya no se puede cancelar.
            </p>
            <p v-if="cancelError" class="cancel-error" role="alert">
              {{ cancelError }}
            </p>
            <button
              type="button"
              class="cancel-button"
              :disabled="cancelling"
              @click="cancelOrder"
            >
              {{ cancelling ? "Cancelando…" : "Cancelar pedido" }}
            </button>
          </section>
          <p v-else-if="cancelError" class="cancel-error" role="alert">
            {{ cancelError }}
          </p>

          <NuxtLink to="/" class="home-button">Volver a la tienda</NuxtLink>
        </aside>
      </div>

      <AdminConfirmDialog
        ref="confirmDialog"
        :title="`¿Cancelar el pedido ${order.trackingNumber}?`"
        confirm-label="Sí, cancelar pedido"
        cancel-label="No, mantener pedido"
      >
        <p>
          El pedido no se enviará y no podrás deshacer la cancelación. Si
          quieres los productos otra vez, tendrás que hacer una compra nueva.
        </p>
      </AdminConfirmDialog>
    </template>
  </div>
</template>

<style scoped>
.confirmed {
  display: flex;
  flex-direction: column;
  gap: 32px;
  width: min(100% - 2 * 80px, 1280px);
  margin: 0 auto;
  padding: 48px 0 56px;
  color: var(--jogo-text);
  line-height: 1.4;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}

.hero__check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 8px;
  border-radius: 50%;
  background-color: var(--jogo-surface);
  color: var(--jogo-purple);
  font-size: 20px;
}

.hero__title {
  font-size: 32px;
  font-weight: var(--font-weight-semibold);
}

.hero__text {
  color: var(--jogo-muted);
}

.grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px;
  border: 1px solid var(--jogo-border);
  border-radius: 10px;
  background-color: var(--jogo-white);
}

.card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.card__heading {
  font-size: 18px;
  font-weight: var(--font-weight-semibold);
}

.card__label {
  font-size: 12px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--jogo-muted);
}

.hero__check--cancelled {
  background-color: var(--color-danger-subtle);
  color: var(--color-danger);
}

.cancel-button {
  padding: 12px;
  border: 1px solid var(--color-danger);
  border-radius: 8px;
  background-color: var(--jogo-white);
  color: var(--color-danger);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.cancel-button:hover {
  background-color: var(--color-danger-subtle);
}

.cancel-button:disabled {
  opacity: 0.6;
  cursor: progress;
}

.cancel-button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.cancel-error {
  padding: 12px;
  border-radius: 8px;
  background-color: var(--color-danger-subtle);
  color: var(--color-danger);
  font-size: 14px;
}

.badge {
  padding: 6px 14px;
  border-radius: 999px;
  background-color: var(--jogo-surface);
  color: var(--jogo-purple);
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
}

.muted {
  color: var(--jogo-muted);
  font-size: 14px;
}

.small {
  font-size: 13px;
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
  width: 52px;
  height: 52px;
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

.home-button {
  display: block;
  padding: 14px;
  border-radius: 8px;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font-weight: var(--font-weight-semibold);
  text-align: center;
  text-decoration: none;
}

.not-found {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: flex-start;
}

.not-found h1 {
  font-size: 28px;
  font-weight: var(--font-weight-semibold);
}

.confirmed :focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .confirmed {
    width: auto;
    margin-inline: 18px;
    padding-top: 28px;
  }

  .hero__title {
    font-size: 26px;
  }

  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
