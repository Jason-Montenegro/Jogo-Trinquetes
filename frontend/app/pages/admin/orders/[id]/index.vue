<script lang="ts" setup>
import { ADMIN_ORDERS, isOrderLocked } from "~/data/adminOrders";

definePageMeta({
  layout: "admin",
  name: "AdminOrderDetail",
  middleware: "admin",
});

const route = useRoute();
const order = computed(() =>
  ADMIN_ORDERS.find((o) => o.trackingNumber === route.params.id),
);
</script>

<template>
  <AdminOrdersDetail v-if="order" title="Detalle del pedido" :order="order">
    <template #actions>
      <NuxtLink
        v-if="!isOrderLocked(order)"
        :to="{ name: 'AdminOrderEdit', params: { id: order.trackingNumber } }"
        class="actions__primary"
      >
        Modificar pedido
      </NuxtLink>
      <NuxtLink :to="{ name: 'AdminOrders' }" class="actions__secondary">
        Volver a pedidos
      </NuxtLink>
    </template>
  </AdminOrdersDetail>
  <p v-else class="order-not-found">No encontramos este pedido.</p>
</template>

<style scoped>
.order-not-found {
  padding: 36px 40px;
  color: var(--jogo-muted);
}

@media (max-width: 768px) {
  .order-not-found {
    padding: 28px 18px;
  }
}
</style>
