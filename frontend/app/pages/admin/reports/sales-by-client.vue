<script lang="ts" setup>
import type {
  ApiSalesByClientReport,
  ReportSortOrder,
  ReportTop,
} from "~/utils/apiReports";

definePageMeta({
  layout: "admin",
  name: "AdminReportsSalesByClient",
  middleware: "admin",
});

const route = useRoute();
const router = useRouter();
const api = useApi();

// the report shown comes from the URL, so it survives a reload and can be shared
const defaults = defaultReportRange();
const queryText = (value: unknown) => (typeof value === "string" ? value : "");
const applied = computed(() => {
  const top = queryText(route.query.top);
  return {
    from: queryText(route.query.from) || defaults.from,
    to: queryText(route.query.to) || defaults.to,
    top: (TOP_OPTIONS.some((option) => option.value === top)
      ? top
      : "10") as ReportTop,
    order: (queryText(route.query.order) === "asc"
      ? "asc"
      : "desc") as ReportSortOrder,
  };
});

// the order is not part of the form: switching it regenerates the report at once
const form = reactive({
  from: applied.value.from,
  to: applied.value.to,
  top: applied.value.top,
});
watch(applied, ({ from, to, top }) => Object.assign(form, { from, to, top }));
const formError = ref("");

const topLabel = computed({
  get: () =>
    TOP_OPTIONS.find((option) => option.value === form.top)?.label ?? "",
  set: (label: string) => {
    form.top =
      TOP_OPTIONS.find((option) => option.label === label)?.value ?? "10";
  },
});
const topLabels = TOP_OPTIONS.map((option) => option.label);

const {
  data: report,
  error,
  status,
} = await useAsyncData(
  "admin-report-sales-by-client",
  () =>
    api<ApiSalesByClientReport>("/admin/reports/sales-by-client", {
      query: applied.value,
    }),
  { watch: [applied] },
);

const colones = (usd: number) => formatPrice(toColones(usd));
const exportRows = computed(() =>
  (report.value?.clients ?? []).map((client) => [
    client.rank,
    client.username,
    client.name,
    client.email,
    toColones(client.amount),
    client.orders,
    toColones(client.averageTicket),
    client.lastPurchase,
  ]),
);
const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

// "Top 10 clientes por monto comprado", or the smallest buyers when ascending
const listTitle = computed(() => {
  const value = report.value;
  if (!value) return "";
  if (value.top === null) return "Clientes por monto comprado";
  return value.order === "desc"
    ? `Top ${value.top} clientes por monto comprado`
    : `${plural(value.top, "cliente", "clientes")} con menor monto comprado`;
});

// phones show a shorter title, so the order switch fits beside it
const listTitleShort = computed(() => {
  const value = report.value;
  if (!value) return "";
  if (value.top === null) return "Clientes";
  return value.order === "desc"
    ? `Top ${value.top} clientes`
    : `${plural(value.top, "cliente", "clientes")} con menor monto`;
});

function generate() {
  formError.value = "";
  if (!form.from || !form.to) {
    formError.value = "Elige las fechas Desde y Hasta.";
    return;
  }
  if (form.from > form.to) {
    formError.value = "La fecha Desde no puede ser posterior a Hasta.";
    return;
  }
  router.replace({ query: { ...form, order: applied.value.order } });
}

function toggleOrder() {
  router.replace({
    query: {
      ...applied.value,
      order: applied.value.order === "desc" ? "asc" : "desc",
    },
  });
}
</script>

<template>
  <div class="sales-report">
    <header class="sales-report__header">
      <h2 class="sales-report__title">Reportes</h2>
      <p class="sales-report__subtitle">
        Analiza el comportamiento de ventas de la tienda por cliente.
      </p>
    </header>

    <AdminReportsTabs />

    <form class="report-filters" novalidate @submit.prevent="generate">
      <div class="report-filters__dates">
        <AdminFormTextField
          v-model="form.from"
          label="Desde"
          type="date"
          :max="form.to || undefined"
        />
        <AdminFormTextField
          v-model="form.to"
          label="Hasta"
          type="date"
          :min="form.from || undefined"
        />
      </div>
      <div class="report-filters__top">
        <AdminFormSelect
          v-model="topLabel"
          label="Mostrar"
          placeholder="Elige cuántos"
          :options="topLabels"
        />
      </div>
      <AdminButton type="submit" class="report-filters__submit">
        Generar reporte
      </AdminButton>
      <p v-if="formError" class="report-filters__error" role="alert">
        {{ formError }}
      </p>
    </form>

    <p v-if="error" class="sales-report__error" role="alert">
      {{ reportErrorMessage(error) }}
    </p>

    <template v-else-if="report">
      <AdminReportsExport
        filename="ventas-por-cliente.csv"
        :headers="[
          'Posición',
          'Usuario',
          'Cliente',
          'Correo',
          'Monto (CRC)',
          'Pedidos',
          'Ticket promedio (CRC)',
          'Última compra',
        ]"
        :rows="exportRows"
      />
      <div class="report-kpis" :aria-busy="status === 'pending'">
        <article class="report-kpi">
          <h3 class="report-kpi__label">Clientes con compras</h3>
          <p class="report-kpi__value">{{ report.totalClients }}</p>
          <p class="report-kpi__detail">En el período seleccionado</p>
        </article>
        <article class="report-kpi">
          <h3 class="report-kpi__label">Monto total vendido</h3>
          <p class="report-kpi__value">{{ colones(report.totalAmount) }}</p>
          <p class="report-kpi__detail">
            {{ plural(report.totalOrders, "pedido", "pedidos") }}
          </p>
        </article>
        <article class="report-kpi">
          <h3 class="report-kpi__label">Ticket promedio general</h3>
          <p class="report-kpi__value">{{ colones(report.averageTicket) }}</p>
          <p class="report-kpi__detail">Monto total ÷ cantidad de pedidos</p>
        </article>
      </div>

      <section class="client-ranking" aria-labelledby="client-ranking-title">
        <div class="client-ranking__header">
          <h3 id="client-ranking-title" class="client-ranking__title">
            <span class="client-ranking__title-long">{{ listTitle }}</span>
            <span class="client-ranking__title-short">{{
              listTitleShort
            }}</span>
          </h3>
          <button
            type="button"
            class="client-ranking__order"
            :aria-label="
              report.order === 'desc'
                ? 'Ordenado de mayor a menor. Cambiar a de menor a mayor'
                : 'Ordenado de menor a mayor. Cambiar a de mayor a menor'
            "
            @click="toggleOrder"
          >
            <span class="client-ranking__order-long">
              {{
                report.order === "desc"
                  ? "Ordenado de mayor a menor ↓"
                  : "Ordenado de menor a mayor ↑"
              }}
            </span>
            <span class="client-ranking__order-short" aria-hidden="true">
              {{
                report.order === "desc" ? "Mayor a menor ↓" : "Menor a mayor ↑"
              }}
            </span>
          </button>
        </div>

        <p v-if="!report.clients.length" class="client-ranking__empty">
          No hay compras en el período seleccionado.
        </p>

        <template v-else>
          <div class="report-table-wrapper">
            <table class="report-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Cliente</th>
                  <th scope="col" class="report-table__number">
                    Monto total comprado
                  </th>
                  <th scope="col" class="report-table__number">
                    Cantidad de pedidos
                  </th>
                  <th scope="col" class="report-table__number">
                    Ticket promedio
                  </th>
                  <th scope="col" class="report-table__number">
                    Última compra
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="client in report.clients" :key="client.username">
                  <td>{{ client.rank }}</td>
                  <th scope="row">
                    <span class="client-ranking__name">{{ client.name }}</span>
                    <span class="client-ranking__email">{{
                      client.email
                    }}</span>
                  </th>
                  <td class="report-table__number report-table__amount">
                    {{ colones(client.amount) }}
                  </td>
                  <td class="report-table__number">{{ client.orders }}</td>
                  <td class="report-table__number">
                    {{ colones(client.averageTicket) }}
                  </td>
                  <td class="report-table__number">
                    {{ formatReportDate(client.lastPurchase) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <ul class="report-cards">
            <li
              v-for="client in report.clients"
              :key="client.username"
              class="report-card"
            >
              <div class="report-card__header">
                <div>
                  <h4 class="client-ranking__name">
                    {{ client.rank }}. {{ client.name }}
                  </h4>
                  <p class="client-ranking__email">{{ client.email }}</p>
                </div>
              </div>
              <dl class="report-card__data">
                <div>
                  <dt>Monto total comprado</dt>
                  <dd class="report-table__amount">
                    {{ colones(client.amount) }}
                  </dd>
                </div>
                <div>
                  <dt>Cantidad de pedidos</dt>
                  <dd>{{ client.orders }}</dd>
                </div>
                <div>
                  <dt>Ticket promedio</dt>
                  <dd>{{ colones(client.averageTicket) }}</dd>
                </div>
                <div>
                  <dt>Última compra</dt>
                  <dd>{{ formatReportDate(client.lastPurchase) }}</dd>
                </div>
              </dl>
            </li>
          </ul>
        </template>
      </section>

      <p class="sales-report__note">
        Mostrando {{ report.clients.length }} de
        {{ plural(report.totalClients, "cliente", "clientes") }}. Ticket
        promedio = monto total comprado ÷ cantidad de pedidos. Los pedidos
        cancelados no se cuentan, y cada venta usa el precio con el que se hizo
        el pedido.
      </p>
    </template>
  </div>
</template>

<style scoped src="~/assets/css/admin-sales-report.css"></style>

<style scoped>
.report-filters__top {
  width: 180px;
}

.client-ranking {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.client-ranking__header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-3);
}

.client-ranking__title {
  font-size: 20px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.client-ranking__order {
  padding: 4px 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  color: var(--jogo-purple);
  cursor: pointer;
}

.client-ranking__order:hover {
  text-decoration: underline;
}

.client-ranking__order:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.client-ranking__order-short,
.client-ranking__title-short {
  display: none;
}

.client-ranking__name {
  display: block;
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.client-ranking__email {
  display: block;
  font-size: 12px;
  color: var(--jogo-muted);
}

.client-ranking__empty {
  padding: var(--space-5);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  font-size: 15px;
  color: var(--jogo-muted);
  text-align: center;
}

@media (max-width: 768px) {
  .report-filters__top {
    width: auto;
  }

  .client-ranking__title {
    font-size: 18px;
  }

  .client-ranking__order-long,
  .client-ranking__title-long {
    display: none;
  }

  .client-ranking__order-short,
  .client-ranking__title-short {
    display: inline;
  }
}
</style>
