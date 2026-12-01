<script lang="ts" setup>
import { ADMIN_ORDER_STATUS_LABELS, type AdminOrder } from "~/data/adminOrders";

const props = defineProps<{
  title: string;
  order: AdminOrder;
}>();

const productsTotal = computed(() =>
  props.order.items.reduce((sum, item) => sum + item.subtotal, 0),
);
</script>

<template>
  <div class="order-detail">
    <h2 class="order-detail__title">{{ title }}</h2>

    <div class="order-detail__heading">
      <p class="order-detail__number">{{ order.trackingNumber }}</p>
      <span class="order-detail__status">
        {{ ADMIN_ORDER_STATUS_LABELS[order.status] }}
      </span>
    </div>

    <div class="order-detail__panels">
      <div class="order-detail__main">
        <slot name="items" />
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
          <slot name="fields">
            <div class="field">
              <p class="field__label">Fecha de entrega</p>
              <p class="field__value">
                {{ order.deliveryDate ?? "Sin registrar" }}
              </p>
            </div>
          </slot>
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
        <div v-if="!$slots.items" class="actions">
          <slot name="actions" />
        </div>
        <slot name="history" />
      </div>

      <section
        class="panel panel--summary"
        aria-labelledby="order-products-title"
      >
        <h3 id="order-products-title" class="panel__title">
          {{ $slots.items ? "Resumen del pedido" : "Productos del pedido" }}
        </h3>
        <template v-if="!$slots.items">
          <AdminOrdersProductRow
            v-for="item in order.items"
            :key="item.id ?? item.name"
            :item="item"
          />
          <hr class="panel__separator" />
        </template>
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
          <p class="summary-row__label">
            {{ $slots.items ? "Total actual" : "Total" }}
          </p>
          <p class="summary-row__value">{{ formatPrice(order.total) }}</p>
        </div>
        <div
          v-if="order.balanceAdjustment"
          class="summary-row summary-row--balance"
        >
          <p class="summary-row__label">
            {{
              order.balanceAdjustment > 0 ? "Saldo a cobrar" : "Crédito a favor"
            }}
          </p>
          <p class="summary-row__value">
            {{ formatPrice(Math.abs(order.balanceAdjustment)) }}
          </p>
        </div>
        <slot name="summary" />
        <p class="panel__note">Pago: {{ order.paymentMethod }}</p>
        <div v-if="$slots.items" class="actions actions--summary">
          <slot name="actions" />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.order-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 100%;
  max-width: 1400px;
  margin-inline: auto;
  padding: clamp(18px, 3vw, 40px);
  line-height: 1.45;
}

.order-detail__title {
  font-size: 28px;
  font-weight: var(--font-weight-bold);
  color: var(--jogo-ink-purple);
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
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(17rem, 1fr);
  align-items: start;
  gap: var(--space-5);
}

.order-detail__main {
  display: grid;
  min-width: 0;
  gap: var(--space-5);
}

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

.panel--summary {
  position: sticky;
  top: var(--space-5);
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

.summary-row--balance {
  padding: var(--space-3);
  background: var(--jogo-lavender);
  border-radius: var(--radius-md);
}

.summary-row--balance .summary-row__value {
  color: var(--jogo-purple);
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

.actions {
  flex-wrap: wrap;
  display: flex;
  gap: var(--space-3);
}

.actions--summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.actions :slotted(.actions__primary),
.actions :slotted(.actions__secondary) {
  display: block;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.actions :slotted(.actions__primary) {
  width: 228px;
  background-color: var(--jogo-purple);
  border: 1px solid var(--jogo-purple);
  color: var(--jogo-white);
}

.actions :slotted(.actions__secondary) {
  min-width: 136px;
  padding-inline: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  color: var(--jogo-purple);
}

.actions :slotted(.actions__secondary:hover) {
  background-color: var(--jogo-surface);
}

.actions :slotted(.actions__primary:focus-visible),
.actions :slotted(.actions__secondary:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 1040px) {
  .order-detail__panels {
    grid-template-columns: minmax(0, 1fr);
  }

  .panel--summary {
    position: static;
  }
}

@media (max-width: 768px) {
  .order-detail {
    padding: 28px 18px;
  }

  .order-detail__title {
    font-size: 26px;
  }

  .panel {
    padding: 20px;
  }

  .actions {
    flex-direction: column;
  }

  .actions :slotted(.actions__primary),
  .actions :slotted(.actions__secondary) {
    width: 100%;
  }
}
</style>
