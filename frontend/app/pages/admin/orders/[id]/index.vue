<script lang="ts" setup>
import AdminOrderHistory from "~/components/admin/orders/AdminOrderHistory.vue";
import { isOrderLocked } from "~/data/adminOrders";
import { fromApiAdminOrder, type ApiAdminOrder } from "~/utils/apiAdminOrders";

definePageMeta({
  layout: "admin",
  name: "AdminOrderDetail",
  middleware: "admin",
});

const route = useRoute();
const api = useApi();
const number = computed(() => String(route.params.id));
// ?cliente= comes from "Ver pedido" on a client's page
const fromClient = computed(() =>
  typeof route.query.cliente === "string" ? route.query.cliente : null,
);
const { data: apiOrder } = await useAsyncData(
  () => `admin-order-${number.value}`,
  () =>
    api<ApiAdminOrder>(
      `/orders/view/${encodeURIComponent(number.value)}`,
    ).catch(() => null),
);
const order = computed(() =>
  apiOrder.value ? fromApiAdminOrder(apiOrder.value) : undefined,
);
const productNames = computed(() =>
  Object.fromEntries(
    (apiOrder.value?.items ?? []).map((item) => [item.internalCode, item.name]),
  ),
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
      <NuxtLink
        v-if="fromClient"
        :to="adminClientPath(fromClient)"
        class="actions__secondary"
      >
        Volver al cliente
      </NuxtLink>
      <NuxtLink v-else :to="{ name: 'AdminOrders' }" class="actions__secondary">
        Volver a pedidos
      </NuxtLink>
    </template>
    <template #history>
      <AdminOrderHistory
        :tracking-number="number"
        :product-names="productNames"
      />
    </template>
  </AdminOrdersDetail>
  <p v-else class="order-not-found">No encontramos este pedido.</p>
</template>

<style scoped>
.order-not-found {
  padding: clamp(18px, 3vw, 40px);
  color: var(--jogo-muted);
}
</style>
