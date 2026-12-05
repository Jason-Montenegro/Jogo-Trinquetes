<script lang="ts" setup>
import AdminOrdersItemEditor from "~/components/admin/orders/AdminOrdersItemEditor.vue";
import { ADMIN_ORDER_STATUS_LABELS, isOrderLocked } from "~/data/adminOrders";
import {
  fromApiAdminOrder,
  type ApiAdminOrder,
  type ApiAdminOrderItem,
  type OrderAddition,
} from "~/utils/apiAdminOrders";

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
const items = computed(() => apiOrder.value?.items ?? []);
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
const quantities = ref<Record<number, number | string>>({});
const additions = ref<OrderAddition[]>([]);
const status = ref("");
const deliveryDate = ref("");
const error = ref("");
const saving = ref(false);
const ready = ref(false);
onMounted(() => {
  ready.value = true;
});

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
    error.value = "";
  },
  { immediate: true },
);

const quantityOf = (item: ApiAdminOrderItem) =>
  quantities.value[item.id] ?? item.quantity;
const validQuantity = (
  quantity: number | string,
  min: number,
  max = 2147483647,
) =>
  typeof quantity === "number" &&
  Number.isInteger(quantity) &&
  quantity >= min &&
  quantity <= max;
const validItems = computed(
  () =>
    items.value.every((item) =>
      validQuantity(
        quantityOf(item),
        0,
        item.productDeleted ? item.quantity : undefined,
      ),
    ) &&
    additions.value.every(({ product, quantity }) =>
      validQuantity(
        quantity,
        1,
        product.allowsBackToBack ? undefined : product.availableQuantity,
      ),
    ),
);
const draftTotal = computed(() => {
  // units added to a line can cost more or less than the units it already has
  const savedLines = items.value.reduce((sum, item) => {
    const quantity = Number(quantityOf(item));
    return (
      sum +
      Math.round(item.unitPrice * 100) * Math.min(quantity, item.quantity) +
      Math.round(item.addedUnitPrice * 100) *
        Math.max(0, quantity - item.quantity)
    );
  }, 0);
  const newLines = additions.value.reduce(
    (sum, item) =>
      sum +
      Math.round(item.product.pricing.price * 100) * Number(item.quantity),
    0,
  );
  return (savedLines + newLines) / 100;
});
const adjustment = computed(
  () =>
    Math.round((draftTotal.value - (apiOrder.value?.total ?? 0)) * 100) / 100,
);
const detailRoute = computed(() => ({
  name: "AdminOrderDetail",
  params: { id: number.value },
}));

async function save() {
  if (!ready.value || saving.value) return;
  const date = deliveryDate.value;
  if (date && order.value && date < order.value.orderDate) {
    error.value =
      "La fecha de entrega no puede ser anterior a la fecha del pedido.";
    return;
  }
  if (canEditItems.value && !validItems.value) {
    error.value = "Revisá las cantidades y las existencias de los productos.";
    return;
  }
  if (
    canEditItems.value &&
    !additions.value.length &&
    !items.value.some((item) => Number(quantityOf(item)) > 0)
  ) {
    error.value = "El pedido debe conservar al menos un producto.";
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
                ...items.value
                  .filter((item) => quantityOf(item) !== item.quantity)
                  .map((item) => ({
                    id: item.id,
                    quantity: Number(quantityOf(item)),
                  })),
                ...additions.value.map(({ product, quantity }) => ({
                  internalCode: product.internalCode,
                  quantity: Number(quantity),
                })),
              ],
            }
          : {}),
      },
    });
    clearNuxtData(`admin-order-${number.value}`);
    clearNuxtData(`order-history-${number.value}`);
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
    return "Revisá los códigos, las cantidades y las existencias de los productos.";
  if (code === "ORDER_LOCKED") return "Este pedido ya no se puede modificar.";
  if (code === "INVALID_DELIVERY_DATE")
    return "La fecha de entrega no puede ser anterior a la fecha del pedido.";
  return "No se pudo guardar el pedido. Intentá de nuevo.";
}
</script>

<template>
  <AdminOrdersDetail
    v-if="order && !isOrderLocked(order)"
    title="Modificar pedido"
    :order="order"
  >
    <template #fields>
      <div class="edit-fields">
        <AdminFormSelect
          v-model="status"
          label="Estado"
          placeholder="Seleccioná un estado"
          :options="statusLabels"
        />
        <AdminFormTextField
          v-model="deliveryDate"
          label="Fecha de entrega"
          type="date"
          :min="order.orderDate"
        />
      </div>
      <AdminNotice v-if="status === 'Entregado' || status === 'Cancelado'">
        Al guardar este estado ya no se podrá modificar el pedido.
        <template v-if="status === 'Cancelado' && canEditItems">
          Las unidades que se tomaron del inventario se devolverán a sus
          productos.</template
        >
        <template v-else-if="status === 'Cancelado'">
          Como el pedido ya fue enviado, el inventario no se repone; si los
          productos regresan, registralos con una actualización de
          stock.</template
        >
      </AdminNotice>
    </template>
    <template v-if="canEditItems" #items>
      <AdminOrdersItemEditor
        v-model:quantities="quantities"
        v-model:additions="additions"
        :items="items"
        :disabled="!ready || saving"
      />
    </template>
    <template v-if="canEditItems && validItems && adjustment !== 0" #summary>
      <dl class="draft-summary" aria-live="polite">
        <div>
          <dt>Total estimado</dt>
          <dd>{{ formatPrice(toColones(draftTotal)) }}</dd>
        </div>
        <div>
          <dt>
            {{
              adjustment > 0
                ? "Aumento de este cambio"
                : "Reducción de este cambio"
            }}
          </dt>
          <dd>{{ formatPrice(toColones(Math.abs(adjustment))) }}</dd>
        </div>
      </dl>
    </template>
    <template #actions>
      <p v-if="error" class="edit-error" role="alert">{{ error }}</p>
      <AdminButton :disabled="!ready || saving" @click="save">
        {{ saving ? "Guardando…" : "Guardar cambios" }}
      </AdminButton>
      <AdminButton :to="detailRoute" variant="light" class="cancel-edit"
        >Cancelar</AdminButton
      >
    </template>
  </AdminOrdersDetail>
  <p v-else class="order-not-found">
    {{
      order
        ? "Este pedido ya no se puede modificar."
        : "No encontramos este pedido."
    }}
  </p>
</template>

<style scoped>
.edit-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}
.draft-summary {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  background: var(--jogo-surface);
  font-size: var(--font-size-sm);
}
.draft-summary > div {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
}
.draft-summary dt {
  color: var(--jogo-muted);
}
.draft-summary dd {
  margin: 0;
  color: var(--jogo-purple);
  font-weight: var(--font-weight-bold);
  text-align: right;
}
.cancel-edit {
  border: 1px solid var(--jogo-border);
}
.cancel-edit:hover {
  background: var(--jogo-surface);
}
.edit-error {
  flex-basis: 100%;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-danger);
  background: var(--color-danger-subtle);
}
.order-not-found {
  padding: clamp(18px, 3vw, 40px);
  color: var(--jogo-muted);
}
@media (max-width: 500px) {
  .edit-fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
