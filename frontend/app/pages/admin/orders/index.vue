<script lang="ts" setup>
import {
  fromApiAdminOrder,
  type ApiAdminOrderPage,
} from "~/utils/apiAdminOrders";

definePageMeta({
  layout: "admin",
  name: "AdminOrders",
  middleware: "admin",
});

const api = useApi();
const { data: page, error } = await useAsyncData("admin-orders", () =>
  api<ApiAdminOrderPage>("/orders/view", { query: { pageSize: 100 } }),
);
const orders = computed(() => (page.value?.items ?? []).map(fromApiAdminOrder));
</script>

<template>
  <div class="admin-orders">
    <h2 class="admin-orders__title">Pedidos</h2>
    <p class="admin-orders__subtitle">
      Consulta los pedidos realizados por tus clientes.
    </p>
    <p v-if="error" class="admin-orders__error" role="alert">
      No pudimos cargar los pedidos. Intenta de nuevo más tarde.
    </p>
    <p v-else-if="orders.length === 0" class="admin-orders__subtitle">
      Todavía no hay pedidos.
    </p>
    <ul v-else class="admin-orders__list">
      <li v-for="order in orders" :key="order.trackingNumber">
        <AdminOrdersCard :order="order" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.admin-orders {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: 40px;
}

.admin-orders__title {
  font-size: 34px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.admin-orders__subtitle {
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.admin-orders__error {
  padding: var(--space-3);
  background-color: var(--color-danger-subtle);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--color-danger);
}

.admin-orders__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

@media (max-width: 768px) {
  .admin-orders {
    padding: 18px;
  }

  .admin-orders__title {
    font-size: 27px;
  }
}
</style>
