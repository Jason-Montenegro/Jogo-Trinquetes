<script lang="ts" setup>
import { ADMIN_ORDERS } from "~/data/adminOrders";

definePageMeta({
  layout: "admin",
  name: "AdminOrders",
  middleware: "admin",
});

const orders = ref(ADMIN_ORDERS);
</script>

<template>
  <div class="admin-orders">
    <h2 class="admin-orders__title">Pedidos</h2>
    <p class="admin-orders__subtitle">
      Consulta los pedidos realizados por tus clientes.
    </p>
    <ul class="admin-orders__list">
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
