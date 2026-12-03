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
const exportRows = computed(() =>
  rows.value.map((row) => [
    row.label,
    row.range,
    row.orders,
    row.amount,
    row.previousAmount,
    row.change,
  ]),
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
      <AdminReportsExport
        filename="ventas-por-periodo.csv"
        :headers="[
          'Período',
          'Rango',
          'Pedidos',
          'Monto vendido (CRC)',
          'Monto período anterior (CRC)',
          'Variación (%)',
        ]"
        :rows="exportRows"
      />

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

<style scoped src="~/assets/css/admin-sales-report.css"></style>
