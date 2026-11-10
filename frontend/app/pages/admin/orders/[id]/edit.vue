<script lang="ts" setup>
import { ADMIN_ORDER_STATUS_LABELS, isOrderLocked } from "~/data/adminOrders";
import { fromApiAdminOrder, type ApiAdminOrder } from "~/utils/apiAdminOrders";

definePageMeta({
  layout: "admin",
  name: "AdminOrderEdit",
  middleware: "admin",
});

const route = useRoute();
const api = useApi();
const number = computed(() => String(route.params.id));
const { data: apiOrder } = await useAsyncData(
  () => `admin-order-edit-${number.value}`,
  () =>
    api<ApiAdminOrder>(
      `/orders/view/${encodeURIComponent(number.value)}`,
    ).catch(() => null),
);
const order = computed(() =>
  apiOrder.value ? fromApiAdminOrder(apiOrder.value) : undefined,
);

// the screen uses the same Spanish labels the database stores
const statusLabels = Object.values(ADMIN_ORDER_STATUS_LABELS);
const status = ref("");
const deliveryDate = ref("");
const error = ref("");
const saving = ref(false);

watch(
  apiOrder,
  (value) => {
    if (!value) return;
    status.value = ADMIN_ORDER_STATUS_LABELS[fromApiAdminOrder(value).status];
    deliveryDate.value = value.deliveryDate ?? "";
  },
  { immediate: true },
);

const detailRoute = computed(() => ({
  name: "AdminOrderDetail",
  params: { id: number.value },
}));

async function save() {
  // the date picker gives YYYY-MM-DD, or "" when empty
  const date = deliveryDate.value;
  if (date && order.value && date < order.value.orderDate) {
    error.value =
      "La fecha de entrega no puede ser anterior a la fecha del pedido.";
    return;
  }

  saving.value = true;
  error.value = "";
  try {
    await api(`/orders/view/${encodeURIComponent(number.value)}`, {
      method: "PATCH",
      body: { status: status.value, deliveryDate: date || null },
    });
    await navigateTo(detailRoute.value);
  } catch (failure) {
    error.value = orderUpdateErrorMessage(failure);
  } finally {
    saving.value = false;
  }
}

function orderUpdateErrorMessage(failure: unknown): string {
  const code = (failure as { data?: { error?: { code?: string } } } | undefined)
    ?.data?.error?.code;
  if (code === "ORDER_LOCKED") return "Este pedido ya no se puede modificar.";
  if (code === "INVALID_DELIVERY_DATE")
    return "La fecha de entrega no puede ser anterior a la fecha del pedido.";
  return "No se pudo guardar el pedido. Intenta de nuevo.";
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
        type="date"
        :min="order.orderDate"
        :error="error"
      />
      <p class="closing-notice">
        Al guardar como Entregado o Cancelado, el pedido quedará bloqueado para
        posteriores cambios.
      </p>
    </template>
    <template #actions>
      <button
        type="button"
        class="actions__primary"
        :disabled="saving"
        @click="save"
      >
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
