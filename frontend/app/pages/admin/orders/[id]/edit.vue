<script lang="ts" setup>
import { toColones } from "~/utils/apiCart";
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
const statusLabels = computed(() =>
  Object.values(ADMIN_ORDER_STATUS_LABELS).filter(
    (label) =>
      apiOrder.value?.status !== "Enviado" ||
      !["Pendiente", "En proceso"].includes(label),
  ),
);
const canEditItems = computed(() =>
  ["Pendiente", "En proceso"].includes(apiOrder.value?.status ?? ""),
);
const quantities = ref<Record<number, number>>({});
const additions = ref<{ internalCode: string; quantity: number }[]>([]);
const productCode = ref("");
const changeInTotal = computed(() =>
  (apiOrder.value?.items ?? []).reduce(
    (sum, item) =>
      sum +
      ((quantities.value[item.id] ?? item.quantity) - item.quantity) *
        item.unitPrice,
    0,
  ),
);

function addProduct() {
  const internalCode = productCode.value.trim();
  if (!internalCode) return;
  if (
    apiOrder.value?.items.some(
      (item) => item.internalCode === internalCode && !item.productDeleted,
    ) ||
    additions.value.some((item) => item.internalCode === internalCode)
  ) {
    error.value = "El producto ya está en el pedido.";
    return;
  }
  additions.value.push({ internalCode, quantity: 1 });
  productCode.value = "";
  error.value = "";
}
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
    quantities.value = Object.fromEntries(
      value.items.map((item) => [item.id, item.quantity]),
    );
    additions.value = [];
    productCode.value = "";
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
      body: {
        status: status.value,
        deliveryDate: date || null,
        ...(canEditItems.value
          ? {
              items: [
                ...(apiOrder.value?.items ?? []).flatMap((item) =>
                  quantities.value[item.id] !== item.quantity
                    ? [{ id: item.id, quantity: quantities.value[item.id] }]
                    : [],
                ),
                ...additions.value,
              ],
            }
          : {}),
      },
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
  if (code === "INVALID_ORDER_ITEMS")
    return "Revisa los códigos, las cantidades y las existencias de los productos.";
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
      <section v-if="canEditItems" class="order-items">
        <h3>Modificar productos</h3>
        <p>Escribe 0 para quitar un producto del pedido.</p>
        <label v-for="item in apiOrder?.items" :key="item.id">
          {{ item.name }}
          <input
            v-model.number="quantities[item.id]"
            type="number"
            min="0"
            :max="item.productDeleted ? item.quantity : undefined"
            :aria-label="`Cantidad de ${item.name}`"
          />
        </label>
        <label v-for="(item, index) in additions" :key="item.internalCode">
          {{ item.internalCode }}
          <input
            v-model.number="item.quantity"
            type="number"
            min="1"
            :aria-label="`Cantidad de ${item.internalCode}`"
          />
          <button type="button" @click="additions.splice(index, 1)">
            Quitar
          </button>
        </label>
        <label>
          Código interno del producto
          <input
            v-model="productCode"
            type="text"
            maxlength="50"
            @keydown.enter.prevent="addProduct"
          />
          <button type="button" @click="addProduct">Agregar</button>
        </label>
        <p v-if="!additions.length">
          Ajuste de este cambio: {{ formatPrice(toColones(changeInTotal)) }}
        </p>
        <p v-else>El precio de los productos nuevos se calcula al guardar.</p>
      </section>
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
.order-items {
  display: grid;
  flex-basis: 100%;
  gap: 8px;
  padding: 12px;
}
.order-items input {
  max-width: 12rem;
  margin-inline: 6px;
}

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
