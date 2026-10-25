<script lang="ts" setup>
import {
  ADMIN_ORDERS,
  ADMIN_ORDER_STATUS_LABELS,
  isOrderLocked,
  type AdminOrderStatus,
} from "~/data/adminOrders";

definePageMeta({
  layout: "admin",
  name: "AdminOrderEdit",
  middleware: "admin",
});

const route = useRoute();
const order = ADMIN_ORDERS.find((o) => o.trackingNumber === route.params.id);

const statusLabels = Object.values(ADMIN_ORDER_STATUS_LABELS);
const status = ref<string>(
  order ? ADMIN_ORDER_STATUS_LABELS[order.status] : "",
);
const deliveryDate = ref(order?.deliveryDate ?? "");
const error = ref("");

const detailRoute = {
  name: "AdminOrderDetail",
  params: { id: route.params.id },
};

async function save() {
  if (!order) return;
  const date = deliveryDate.value.trim();
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    error.value = "Usa el formato AAAA-MM-DD.";
    return;
  }

  // ejemplos preliminares: se guarda en memoria hasta tener API
  order.status = (
    Object.keys(ADMIN_ORDER_STATUS_LABELS) as AdminOrderStatus[]
  ).find((key) => ADMIN_ORDER_STATUS_LABELS[key] === status.value)!;
  order.deliveryDate = date || null;
  await navigateTo(detailRoute);
}
</script>

<template>
  <AdminOrdersDetail
    v-if="order && !isOrderLocked(order)"
    title="Modificar pedido"
    :order="order"
  >
    <template #fields>
      <AdminFormSelect
        v-model="status"
        label="Estado"
        placeholder="Selecciona un estado"
        :options="statusLabels"
      />
      <AdminFormTextField
        v-model="deliveryDate"
        label="Fecha de entrega"
        placeholder="AAAA-MM-DD"
        inputmode="numeric"
        :error="error"
      />
      <p class="closing-notice">
        Al guardar como Entregado o Cancelado, el pedido quedará bloqueado para
        posteriores cambios.
      </p>
    </template>
    <template #actions>
      <button type="button" class="actions__primary" @click="save">
        Guardar cambios
      </button>
      <NuxtLink :to="detailRoute" class="actions__secondary">Cancelar</NuxtLink>
    </template>
  </AdminOrdersDetail>
  <p v-else-if="order" class="order-not-found">
    Este pedido ya no se puede modificar.
  </p>
  <p v-else class="order-not-found">No encontramos este pedido.</p>
</template>

<style scoped>
.closing-notice {
  padding: var(--space-3);
  background-color: var(--jogo-surface);
  border-radius: var(--radius-md);
  font-size: 13px;
  color: var(--jogo-muted);
}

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
