<script lang="ts" setup>
import { ADMIN_ORDER_STATUS_LABELS, type AdminOrder } from "~/data/adminOrders";

const props = defineProps<{
  order: AdminOrder;
  // set on a client's page, so the order detail links back to it
  client?: string;
}>();

const orderLink = computed(() => ({
  path: `/admin/orders/${props.order.trackingNumber}`,
  query: props.client ? { cliente: props.client } : undefined,
}));
</script>

<template>
  <article class="order-card">
    <h3 class="order-card__number">{{ order.trackingNumber }}</h3>
    <div class="order-card__data">
      <p class="order-card__customer">{{ order.customerName }}</p>
      <p class="order-card__date">{{ order.orderDate }}</p>
      <p class="order-card__status">
        {{ ADMIN_ORDER_STATUS_LABELS[order.status] }}
      </p>
      <p class="order-card__total">{{ formatPrice(order.total) }}</p>
    </div>
    <NuxtLink
      :to="orderLink"
      class="order-card__action"
      :aria-label="`Ver pedido ${order.trackingNumber}`"
    >
      Ver pedido
    </NuxtLink>
  </article>
</template>

<style scoped>
.order-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  padding: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.order-card__number,
.order-card__total {
  font-size: 18px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.45;
  color: var(--jogo-text);
}

.order-card__data {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
}

.order-card__customer {
  width: 260px;
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-text);
}

.order-card__date {
  width: 160px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-text);
}

.order-card__status {
  width: 180px;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-purple);
}

.order-card__total {
  width: 200px;
}

.order-card__action {
  width: 180px;
  padding: var(--space-3);
  background-color: var(--jogo-white);
  border-radius: var(--radius-md);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  text-align: center;
  text-decoration: none;
  color: var(--jogo-purple);
}

.order-card__action:hover {
  background-color: var(--jogo-surface);
}

.order-card__action:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .order-card {
    align-items: stretch;
  }

  .order-card__data {
    flex-direction: column;
  }

  .order-card__customer,
  .order-card__date,
  .order-card__status,
  .order-card__total,
  .order-card__action {
    width: 100%;
  }
}
</style>
