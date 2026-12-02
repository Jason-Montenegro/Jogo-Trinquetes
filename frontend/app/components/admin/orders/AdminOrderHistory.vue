<script setup lang="ts">
type Change<T> = { before: T; after: T };
type HistoryEntry = {
  id: number;
  actor: string | null;
  date: string;
  changes: {
    status?: Change<string>;
    deliveryDate?: Change<string | null>;
    items?: ({ code: string } & Change<number>)[];
    adjustment?: number;
    // set when the client cancels the order from the store
    cancelledByClient?: boolean;
    restocked?: { code: string; units: number }[];
  } | null;
};

const props = defineProps<{
  trackingNumber: string;
  productNames: Record<string, string>;
}>();
const api = useApi();
const { data, status, error } = await useAsyncData(
  () => `order-history-${props.trackingNumber}`,
  () =>
    api<HistoryEntry[]>(
      `/admin/orders/${encodeURIComponent(props.trackingNumber)}/history`,
    ),
);
const page = ref(1);
const pageSize = 5;
const totalPages = computed(() =>
  Math.max(1, Math.ceil((data.value?.length ?? 0) / pageSize)),
);
const entries = computed(
  () =>
    data.value?.slice((page.value - 1) * pageSize, page.value * pageSize) ?? [],
);
watch(
  () => props.trackingNumber,
  () => {
    page.value = 1;
  },
);
const dateFormatter = new Intl.DateTimeFormat("es-CR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Costa_Rica",
});
const formatDelivery = (date: string | null) =>
  date ? formatReportDate(date) : "Sin fecha";
</script>

<template>
  <section class="history" aria-labelledby="history-title">
    <header class="history__heading">
      <h3 id="history-title">Bitácora de modificaciones</h3>
      <p>Quién modificó el pedido, cuándo y qué cambió.</p>
    </header>

    <AdminNotice v-if="status === 'pending'"
      >Consultando las modificaciones…</AdminNotice
    >
    <p v-else-if="error" class="history__error" role="alert">
      No se pudo consultar la bitácora.
    </p>
    <p v-else-if="!entries.length" class="history__empty">
      Todavía no hay modificaciones registradas.
    </p>
    <template v-else>
      <ol class="history__entries">
        <li v-for="entry in entries" :key="entry.id" class="history__entry">
          <div class="history__metadata">
            <strong>{{ entry.actor ?? "Sin usuario registrado" }}</strong>
            <time :datetime="entry.date">{{
              dateFormatter.format(new Date(entry.date))
            }}</time>
          </div>
          <dl class="history__changes">
            <div v-if="entry.changes?.status">
              <dt>Estado</dt>
              <dd>
                {{ entry.changes.status.before }}
                <span aria-hidden="true">→</span>
                {{ entry.changes.status.after }}
              </dd>
            </div>
            <div v-if="entry.changes?.cancelledByClient">
              <dt>Cancelación</dt>
              <dd>Cancelado por el cliente desde la tienda</dd>
            </div>
            <div
              v-for="item in entry.changes?.restocked"
              :key="`restock-${item.code}`"
            >
              <dt>{{ productNames[item.code] ?? item.code }}</dt>
              <dd>
                Devuelto al inventario · {{ item.units }}
                {{ item.units === 1 ? "unidad" : "unidades" }}
              </dd>
            </div>
            <div v-if="entry.changes?.deliveryDate">
              <dt>Fecha de entrega</dt>
              <dd>
                {{ formatDelivery(entry.changes.deliveryDate.before) }}
                <span aria-hidden="true">→</span>
                {{ formatDelivery(entry.changes.deliveryDate.after) }}
              </dd>
            </div>
            <div
              v-for="(item, index) in entry.changes?.items"
              :key="`${item.code}-${index}`"
            >
              <dt>{{ productNames[item.code] ?? item.code }}</dt>
              <dd>
                <template v-if="item.before === 0"
                  >Agregado · {{ item.after }}
                  {{ item.after === 1 ? "unidad" : "unidades" }}</template
                >
                <template v-else-if="item.after === 0"
                  >Quitado · {{ item.before }}
                  {{ item.before === 1 ? "unidad" : "unidades" }}</template
                >
                <template v-else
                  >{{ item.before }} <span aria-hidden="true">→</span>
                  {{ item.after }} unidades</template
                >
              </dd>
            </div>
            <div v-if="entry.changes?.adjustment">
              <dt>
                {{
                  entry.changes.adjustment > 0
                    ? "Aumento del importe"
                    : "Reducción del importe"
                }}
              </dt>
              <dd class="history__money">
                {{ formatPrice(toColones(Math.abs(entry.changes.adjustment))) }}
              </dd>
            </div>
          </dl>
        </li>
      </ol>
      <AdminPagination v-model="page" :total-pages="totalPages" />
    </template>
  </section>
</template>

<style scoped>
.history {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-5);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  background: var(--jogo-white);
}
.history__heading {
  display: grid;
  gap: var(--space-1);
}
.history__heading h3 {
  color: var(--jogo-ink-purple);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}
.history__heading p,
.history__empty {
  color: var(--jogo-muted);
  font-size: var(--font-size-sm);
}
.history__empty,
.history__error {
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--jogo-surface);
}
.history__error {
  background: var(--color-danger-subtle);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}
.history__entries {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.history__entry {
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--jogo-border);
  border-inline-start: 4px solid var(--jogo-purple);
  border-radius: var(--radius-md);
  background: var(--jogo-surface);
}
.history__metadata {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--jogo-border);
}
.history__metadata strong {
  color: var(--jogo-ink-purple);
  overflow-wrap: anywhere;
}
.history__metadata time {
  color: var(--jogo-muted);
  font-size: var(--font-size-sm);
}
.history__changes {
  display: grid;
  gap: var(--space-2);
  padding-top: var(--space-3);
  font-size: var(--font-size-sm);
}
.history__changes > div {
  display: grid;
  gap: var(--space-1) var(--space-4);
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}
.history__changes dt {
  color: var(--jogo-muted);
  overflow-wrap: anywhere;
}
.history__changes dd {
  margin: 0;
  font-weight: var(--font-weight-semibold);
  overflow-wrap: anywhere;
}
.history__changes dd span {
  padding-inline: var(--space-1);
  color: var(--jogo-purple);
}
.history__money {
  color: var(--jogo-purple);
}
@media (max-width: 600px) {
  .history {
    padding: var(--space-4);
  }
  .history__changes > div {
    grid-template-columns: 1fr;
  }
}
</style>
