<script lang="ts" setup>
import type { ApiSalesByPeriodReport, ReportGroupBy } from "~/utils/apiReports";

definePageMeta({
  layout: "admin",
  name: "AdminReportsSalesByPeriod",
  middleware: "admin",
});

const route = useRoute();
const router = useRouter();
const api = useApi();

// the report shown comes from the URL, so it survives a reload and can be shared
const defaults = defaultReportRange();
const queryText = (value: unknown) => (typeof value === "string" ? value : "");
const applied = computed(() => {
  const groupBy = queryText(route.query.groupBy);
  return {
    from: queryText(route.query.from) || defaults.from,
    to: queryText(route.query.to) || defaults.to,
    groupBy: (GROUP_BY_OPTIONS.some((option) => option.value === groupBy)
      ? groupBy
      : "week") as ReportGroupBy,
  };
});

const form = reactive({ ...applied.value });
watch(applied, (value) => Object.assign(form, value));
const formError = ref("");

const {
  data: report,
  error,
  status,
} = await useAsyncData(
  "admin-report-sales-by-period",
  () =>
    api<ApiSalesByPeriodReport>("/admin/reports/sales-by-period", {
      query: applied.value,
    }),
  { watch: [applied] },
);

const rows = computed(() =>
  report.value ? toSalesPeriodRows(report.value) : [],
);
const noun = computed(() => GROUP_BY_NOUN[report.value?.groupBy ?? "week"]);
const totalAmount = computed(
  () =>
    Math.round(rows.value.reduce((sum, row) => sum + row.amount, 0) * 100) /
    100,
);
const periodCount = computed(() => {
  const count = rows.value.length;
  const plural = { día: "días", semana: "semanas", mes: "meses" }[noun.value];
  return `${count} ${count === 1 ? noun.value : plural}`;
});

// the last period against the one before it
const lastChange = computed(() => {
  const last = rows.value.at(-1);
  const previous = rows.value.at(-2);
  if (!last || !previous) return null;
  return {
    title:
      report.value?.groupBy === "week"
        ? "Variación última semana"
        : report.value?.groupBy === "day"
          ? "Variación último día"
          : "Variación último mes",
    value: last.change === null ? "—" : formatChange(last.change, true),
    detail: `${last.label} vs. ${previous.label.charAt(0).toLowerCase()}${previous.label.slice(1)}`,
  };
});

const CHART_TITLES: Record<ReportGroupBy, string> = {
  day: "Ventas por día",
  week: "Ventas por semana",
  month: "Ventas por mes",
};
const chartTitle = computed(
  () => CHART_TITLES[report.value?.groupBy ?? "week"],
);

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
  router.replace({ query: { ...form } });
}
</script>

<template>
  <div class="sales-report">
    <header class="sales-report__header">
      <h2 class="sales-report__title">Reportes</h2>
      <p class="sales-report__subtitle">
        Analiza el comportamiento de ventas de la tienda por período.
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
      <div class="report-filters__group">
        <span id="group-by-label" class="report-filters__label">
          Agrupar por
        </span>
        <div
          class="segmented"
          role="radiogroup"
          aria-labelledby="group-by-label"
        >
          <button
            v-for="option in GROUP_BY_OPTIONS"
            :key="option.value"
            type="button"
            role="radio"
            class="segmented__option"
            :aria-checked="form.groupBy === option.value"
            @click="form.groupBy = option.value"
          >
            {{ option.label }}
          </button>
        </div>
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
      <div class="report-kpis" :aria-busy="status === 'pending'">
        <article class="report-kpi">
          <h3 class="report-kpi__label">Monto vendido</h3>
          <p class="report-kpi__value">{{ formatPrice(totalAmount) }}</p>
          <p class="report-kpi__detail">
            {{ periodCount
            }}<span class="report-kpi__mobile-only">
              · {{ report.totalOrders }} pedidos</span
            >
          </p>
        </article>
        <article class="report-kpi report-kpi--secondary">
          <h3 class="report-kpi__label">Pedidos</h3>
          <p class="report-kpi__value">{{ report.totalOrders }}</p>
          <p class="report-kpi__detail">En el período seleccionado</p>
        </article>
        <article v-if="lastChange" class="report-kpi report-kpi--secondary">
          <h3 class="report-kpi__label">{{ lastChange.title }}</h3>
          <p class="report-kpi__value">{{ lastChange.value }}</p>
          <p class="report-kpi__detail">{{ lastChange.detail }}</p>
        </article>
      </div>

      <AdminReportsBarChart :title="chartTitle" :rows="rows" />

      <div class="report-table-wrapper">
        <table class="report-table">
          <thead>
            <tr>
              <th scope="col">Período</th>
              <th scope="col" class="report-table__number">Pedidos</th>
              <th scope="col" class="report-table__number">Monto vendido</th>
              <th scope="col" class="report-table__number">
                Monto período anterior
              </th>
              <th scope="col" class="report-table__number">Variación</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.range">
              <th scope="row">
                <span class="report-table__period">{{ row.label }}</span>
                <span class="report-table__range">{{ row.range }}</span>
              </th>
              <td class="report-table__number">{{ row.orders }}</td>
              <td class="report-table__number report-table__amount">
                {{ formatPrice(row.amount) }}
              </td>
              <td class="report-table__number">
                {{
                  row.previousAmount === null
                    ? "—"
                    : formatPrice(row.previousAmount)
                }}
              </td>
              <td class="report-table__number">
                <AdminReportsChange
                  :change="row.change"
                  :previous-amount="row.previousAmount"
                />
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td class="report-table__number">{{ report.totalOrders }}</td>
              <td class="report-table__number">
                {{ formatPrice(totalAmount) }}
              </td>
              <td />
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <ul class="report-cards">
        <li v-for="row in rows" :key="row.range" class="report-card">
          <div class="report-card__header">
            <div>
              <h3 class="report-table__period">{{ row.label }}</h3>
              <p class="report-table__range">{{ row.range }}</p>
            </div>
            <AdminReportsChange
              :change="row.change"
              :previous-amount="row.previousAmount"
            />
          </div>
          <dl class="report-card__data">
            <div>
              <dt>Monto vendido</dt>
              <dd class="report-table__amount">
                {{ formatPrice(row.amount) }}
              </dd>
            </div>
            <div>
              <dt>Pedidos</dt>
              <dd>{{ row.orders }}</dd>
            </div>
            <div>
              <dt>Período anterior</dt>
              <dd>
                {{
                  row.previousAmount === null
                    ? "—"
                    : formatPrice(row.previousAmount)
                }}
              </dd>
            </div>
          </dl>
        </li>
      </ul>

      <p class="sales-report__note">
        Variación = (monto del período − monto del período anterior) ÷ monto del
        período anterior. Los pedidos cancelados no se cuentan, y cada venta usa
        el precio con el que se hizo el pedido.
      </p>
    </template>
  </div>
</template>

<style scoped>
.sales-report {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: 40px;
}

.sales-report__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.sales-report__title {
  font-size: 34px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.sales-report__subtitle,
.sales-report__note {
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.sales-report__note {
  font-size: 13px;
}

.sales-report__error,
.report-filters__error {
  padding: var(--space-3);
  background-color: var(--color-danger-subtle);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--color-danger);
}

/* ---------- filters ---------- */
.report-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-4);
  padding: 20px;
  background-color: var(--jogo-surface);
  border-radius: var(--radius-lg);
}

.report-filters__dates {
  display: flex;
  gap: var(--space-4);
}

.report-filters__dates > * {
  width: 200px;
}

.report-filters__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.report-filters__label {
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-muted);
}

.report-filters__submit {
  min-width: 220px;
}

.report-filters__error {
  flex-basis: 100%;
}

.segmented {
  display: flex;
  gap: 4px;
  padding: 4px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
}

.segmented__option {
  padding: 10px 20px;
  background: none;
  border: none;
  border-radius: 6px;
  font: inherit;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-text);
  cursor: pointer;
}

.segmented__option[aria-checked="true"] {
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font-weight: var(--font-weight-semibold);
}

.segmented__option:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/* ---------- indicators ---------- */
.report-kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.report-kpis[aria-busy="true"] {
  opacity: 0.6;
}

.report-kpi {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 20px;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.report-kpi__label {
  font-size: 12px;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--jogo-muted);
}

.report-kpi__value {
  font-size: 26px;
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  color: var(--jogo-ink-purple);
}

.report-kpi__detail {
  font-size: 13px;
  color: var(--jogo-muted);
}

.report-kpi__mobile-only {
  display: none;
}

/* ---------- table ---------- */
.report-table-wrapper {
  overflow-x: auto;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.report-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  color: var(--jogo-text);
}

.report-table th,
.report-table td {
  padding: 16px 20px;
  text-align: left;
  font-weight: var(--font-weight-regular);
  border-bottom: 1px solid var(--jogo-border);
}

.report-table thead th {
  padding-block: 14px;
  background-color: var(--jogo-surface);
  font-size: 12px;
  text-transform: uppercase;
  color: var(--jogo-muted);
}

.report-table tbody tr:last-child > * {
  border-bottom: none;
}

.report-table tfoot > tr > * {
  background-color: var(--jogo-surface);
  border-top: 1px solid var(--jogo-border);
  border-bottom: none;
  font-weight: var(--font-weight-semibold);
}

.report-table .report-table__number {
  text-align: right;
  white-space: nowrap;
}

.report-table__period {
  display: block;
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.report-table__range {
  display: block;
  font-size: 12px;
  color: var(--jogo-muted);
}

.report-table__amount {
  font-weight: var(--font-weight-semibold);
}

.report-cards {
  display: none;
}

/* ---------- phones ---------- */
@media (max-width: 1100px) {
  .report-filters__dates > * {
    width: 160px;
  }
}

@media (max-width: 768px) {
  .sales-report {
    padding: 28px 18px;
  }

  .sales-report__title {
    font-size: 27px;
  }

  .report-filters {
    flex-direction: column;
    align-items: stretch;
  }

  .report-filters__dates > * {
    flex: 1;
    width: auto;
  }

  .segmented {
    align-self: flex-start;
  }

  .report-kpis {
    grid-template-columns: 1fr;
  }

  .report-kpi--secondary {
    display: none;
  }

  .report-kpi__mobile-only {
    display: inline;
  }

  .report-table-wrapper {
    display: none;
  }

  .report-cards {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    list-style: none;
  }

  .report-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: 18px;
    border: 1px solid var(--jogo-border);
    border-radius: var(--radius-lg);
  }

  .report-card__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-3);
    padding-bottom: var(--space-3);
    border-bottom: 1px solid var(--jogo-border);
  }

  .report-card__data {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    font-size: 14px;
  }

  .report-card__data > div {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .report-card__data dt {
    color: var(--jogo-muted);
  }
}
</style>
