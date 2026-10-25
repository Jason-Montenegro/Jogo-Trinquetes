<script lang="ts" setup>
import { ADMIN_ORDERS, ADMIN_ORDER_STATUS_LABELS } from "~/data/adminOrders";

definePageMeta({
  layout: "admin",
  name: "AdminOrderDetail",
  middleware: "admin",
});

const route = useRoute();
const order = computed(() =>
  ADMIN_ORDERS.find((o) => o.trackingNumber === route.params.id),
);

const productsTotal = computed(
  () => order.value?.items.reduce((sum, item) => sum + item.subtotal, 0) ?? 0,
);

// entregados y cancelados ya no se modifican
const isLocked = computed(
  () =>
    order.value?.status === "delivered" || order.value?.status === "cancelled",
);
</script>

<template>
  <div class="order-detail">
    <h2 class="order-detail__title">Detalle del pedido</h2>

    <p v-if="!order" class="order-detail__not-found">
      No encontramos este pedido.
    </p>

    <template v-else>
      <div class="order-detail__heading">
        <p class="order-detail__number">{{ order.trackingNumber }}</p>
        <span class="order-detail__status">
          {{ ADMIN_ORDER_STATUS_LABELS[order.status] }}
        </span>
      </div>

      <div class="order-detail__panels">
        <section class="panel panel--data" aria-labelledby="order-data-title">
          <h3 id="order-data-title" class="panel__title">Datos del pedido</h3>
          <div class="field field--customer">
            <p class="field__label">Cliente</p>
            <p class="field__customer-name">{{ order.customerName }}</p>
            <p class="field__customer-email">{{ order.customerEmail }}</p>
          </div>
          <hr class="panel__separator" />
          <div class="field">
            <p class="field__label">Fecha de solicitud</p>
            <p class="field__value">{{ order.orderDate }}</p>
          </div>
          <div class="field">
            <p class="field__label">Fecha de entrega</p>
            <p class="field__value">
              {{ order.deliveryDate ?? "Sin registrar" }}
            </p>
          </div>
          <hr class="panel__separator" />
          <div class="field">
            <p class="field__label">Dirección de entrega</p>
            <p class="field__value">
              <template v-for="(line, index) in order.address" :key="index">
                <br v-if="index > 0" />{{ line }}
              </template>
            </p>
          </div>
        </section>

        <section
          class="panel panel--summary"
          aria-labelledby="order-products-title"
        >
          <h3 id="order-products-title" class="panel__title">
            Productos del pedido
          </h3>
          <AdminOrdersProductRow
            v-for="item in order.items"
            :key="item.name"
            :item="item"
          />
          <hr class="panel__separator" />
          <div class="summary-row">
            <p class="summary-row__label">Productos</p>
            <p class="summary-row__value">{{ formatPrice(productsTotal) }}</p>
          </div>
          <div class="summary-row">
            <p class="summary-row__label">IVA del 13 %</p>
            <p class="summary-row__value">Incluido</p>
          </div>
          <hr class="panel__separator" />
          <div class="summary-row summary-row--total">
            <p class="summary-row__label">Total</p>
            <p class="summary-row__value">{{ formatPrice(order.total) }}</p>
          </div>
          <p class="panel__note">{{ order.paymentMethod }}</p>
        </section>
      </div>

      <div class="actions">
        <NuxtLink
          v-if="!isLocked"
          :to="`/admin/orders/${order.trackingNumber}/edit`"
          class="actions__primary"
        >
          Modificar pedido
        </NuxtLink>
        <NuxtLink :to="{ name: 'AdminOrders' }" class="actions__secondary">
          Volver a pedidos
        </NuxtLink>
      </div>
    </template>
  </div>
</template>

<style scoped>
.order-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: 36px 40px 40px;
  line-height: 1.45;
}

.order-detail__title {
  font-size: 28px;
  font-weight: var(--font-weight-bold);
  color: var(--jogo-ink-purple);
}

.order-detail__not-found {
  color: var(--jogo-muted);
}

.order-detail__heading {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.order-detail__number {
  flex: 1;
  min-width: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-muted);
}

.order-detail__status {
  min-width: 100px;
  padding: 6px 12px;
  background-color: var(--jogo-lavender);
  border-radius: 16px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.order-detail__panels {
  display: flex;
  align-items: flex-start;
  gap: var(--space-5);
}

/* Paneles */
.panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  padding: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.panel--data {
  flex: 647 1 0;
}

.panel--summary {
  flex: 464 1 0;
}

.panel__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.panel__separator {
  width: 100%;
  height: 1px;
  margin: 0;
  background-color: var(--jogo-border);
  border: none;
}

.panel__note {
  font-size: var(--font-size-xs);
  color: var(--jogo-muted);
}

/* Datos */
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field--customer {
  gap: var(--space-1);
}

.field__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  text-transform: uppercase;
  color: var(--jogo-muted);
}

.field__value {
  font-size: 14px;
  color: var(--jogo-text);
}

.field__customer-name {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.field__customer-email {
  font-size: 14px;
  color: var(--jogo-muted);
}

/* Resumen */
.summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  font-size: 14px;
}

.summary-row__label {
  color: var(--jogo-muted);
}

.summary-row__value {
  font-weight: var(--font-weight-semibold);
  text-align: right;
  color: var(--jogo-text);
}

.summary-row--total .summary-row__label {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.summary-row--total .summary-row__value {
  font-size: var(--font-size-2xl);
  color: var(--jogo-purple);
}

/* Acciones */
.actions {
  display: flex;
  gap: var(--space-3);
}

.actions__primary,
.actions__secondary {
  display: block;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  text-align: center;
  text-decoration: none;
}

.actions__primary {
  width: 228px;
  background-color: var(--jogo-purple);
  border: 1px solid var(--jogo-purple);
  color: var(--jogo-white);
}

.actions__secondary {
  width: 180px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  color: var(--jogo-purple);
}

.actions__secondary:hover {
  background-color: var(--jogo-surface);
}

.actions__primary:focus-visible,
.actions__secondary:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .order-detail {
    padding: 28px 18px;
  }

  .order-detail__title {
    font-size: 26px;
  }

  .order-detail__panels {
    flex-direction: column;
    align-items: stretch;
  }

  .panel {
    padding: 20px;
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
