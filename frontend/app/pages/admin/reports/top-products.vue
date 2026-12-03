<script setup lang="ts">
type TopRow = {
  code: string;
  name: string;
  family: string;
  deleted: boolean;
  units: number;
  amount: number;
};
type Report = {
  from: string;
  to: string;
  days: number;
  since: string;
  totalUnits: number;
  totalAmount: number;
  productsWithSales: number;
  byUnits: TopRow[];
  byAmount: TopRow[];
  idle: {
    code: string;
    name: string;
    family: string;
    stock: number;
    lastSale: string | null;
    daysWithoutSales: number | null;
  }[];
};

const DEFAULT_DAYS = "30";
const api = useApi();
const route = useRoute();
const router = useRouter();
const defaults = defaultReportRange();
const query = (name: string) =>
  typeof route.query[name] === "string" ? route.query[name] : undefined;
const applied = computed(() => ({
  from: query("from") ?? defaults.from,
  to: query("to") ?? defaults.to,
  days: query("days") ?? DEFAULT_DAYS,
}));
const filters = reactive({ ...applied.value });
const search = ref("");
const page = ref(1);
const pageSize = 12;
const formError = ref("");

watch(applied, (value) => {
  Object.assign(filters, value);
  page.value = 1;
});
watch(search, () => {
  page.value = 1;
});

const { data, status, error, refresh } = await useAsyncData(
  "top-products",
  () => api<Report>("/admin/reports/top-products", { query: applied.value }),
  { watch: [applied] },
);

const idle = computed(() => {
  const term = search.value.trim().toLowerCase();
  return (
    data.value?.idle.filter(
      (row) =>
        row.name.toLowerCase().includes(term) ||
        row.code.toLowerCase().includes(term),
    ) ?? []
  );
});
const totalPages = computed(() =>
  Math.max(1, Math.ceil(idle.value.length / pageSize)),
);
const visible = computed(() =>
  idle.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);
const tops = computed(() =>
  data.value
    ? [
        {
          id: "top-units",
          title: "Top 10 por unidades",
          rows: data.value.byUnits,
          measure: "units" as const,
        },
        {
          id: "top-amount",
          title: "Top 10 por monto",
          rows: data.value.byAmount,
          measure: "amount" as const,
        },
      ]
    : [],
);
const topByAmount = computed(() => data.value?.byAmount ?? []);
const maxTopAmount = computed(() =>
  Math.max(...topByAmount.value.map((row) => row.amount), 0),
);
const exportRows = computed(() => [
  ...(data.value?.byUnits ?? []).map((row, index) => [
    "Top por unidades",
    index + 1,
    row.code,
    row.name,
    row.family,
    row.units,
    toColones(row.amount),
    row.deleted ? "Eliminado" : "Activo",
  ]),
  ...(data.value?.byAmount ?? []).map((row, index) => [
    "Top por monto",
    index + 1,
    row.code,
    row.name,
    row.family,
    row.units,
    toColones(row.amount),
    row.deleted ? "Eliminado" : "Activo",
  ]),
  ...(data.value?.idle ?? []).map((row) => [
    "Sin ventas recientes",
    null,
    row.code,
    row.name,
    row.family,
    row.stock,
    row.lastSale,
    row.daysWithoutSales,
  ]),
]);

const format = (value: number) => formatPrice(toColones(value));
const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

async function applyFilters() {
  formError.value = "";
  if (!filters.from || !filters.to || filters.from > filters.to) {
    formError.value = "Elegí un rango de fechas válido.";
    return;
  }
  const days = filters.days.trim();
  if (!/^\d+$/.test(days) || Number(days) < 1 || Number(days) > 3650) {
    formError.value =
      "Los días sin ventas deben ser un número entero entre 1 y 3650.";
    return;
  }
  page.value = 1;
  const next = {
    from: filters.from,
    to: filters.to,
    days: String(Number(days)),
  };
  if (
    next.from === applied.value.from &&
    next.to === applied.value.to &&
    next.days === applied.value.days
  ) {
    await refresh();
  } else {
    await router.replace({ query: next });
  }
}
</script>

<template>
  <section class="report-view">
    <header class="report-view__header">
      <h2>Productos más vendidos</h2>
      <p>
        Consultá los productos que más se venden y los que llevan tiempo sin
        venderse.
      </p>
    </header>
    <AdminReportsTabs />

    <form
      class="report-view__filters top-filters"
      novalidate
      @submit.prevent="applyFilters"
    >
      <AdminFormTextField
        v-model="filters.from"
        label="Desde"
        type="date"
        :max="filters.to || undefined"
      />
      <AdminFormTextField
        v-model="filters.to"
        label="Hasta"
        type="date"
        :min="filters.from || undefined"
      />
      <AdminFormTextField
        v-model="filters.days"
        label="Sin ventas en los últimos (días)"
        inputmode="numeric"
        placeholder="30"
      />
      <AdminButton type="submit" :disabled="status === 'pending'"
        >Generar reporte</AdminButton
      >
      <p v-if="formError" class="report-view__error form-error" role="alert">
        {{ formError }}
      </p>
    </form>

    <AdminNotice v-if="status === 'pending'"
      >Consultando las ventas…</AdminNotice
    >
    <p v-else-if="error" class="report-view__error" role="alert">
      {{ reportErrorMessage(error) }}
    </p>
    <template v-else-if="data">
      <AdminReportsExport
        filename="productos-mas-vendidos.csv"
        :headers="[
          'Lista',
          'Posición',
          'Código',
          'Producto',
          'Familia',
          'Unidades/Existencias',
          'Monto/Última venta (CRC/fecha)',
          'Estado/Días sin ventas',
        ]"
        :rows="exportRows"
      />
      <section
        v-if="topByAmount.length"
        class="report-view__panel product-chart"
        aria-labelledby="top-product-chart"
      >
        <div class="report-view__panel-header">
          <h3 id="top-product-chart">Monto vendido por producto</h3>
        </div>
        <ol class="product-chart__list">
          <li v-for="row in topByAmount" :key="row.code">
            <div class="product-chart__label">
              <span>{{ row.name }} · {{ row.code }}</span>
              <strong>{{ format(row.amount) }}</strong>
            </div>
            <div
              class="product-chart__track"
              role="img"
              :aria-label="`${row.name}: ${format(row.amount)}`"
            >
              <span
                class="product-chart__bar"
                :style="{
                  width: `${(row.amount / (maxTopAmount || 1)) * 100}%`,
                }"
              />
            </div>
          </li>
        </ol>
      </section>
      <div class="report-view__metrics">
        <article class="report-view__metric report-view__metric--primary">
          <h3>Unidades vendidas</h3>
          <strong>{{ data.totalUnits }}</strong>
          <p>
            {{ formatReportDate(data.from) }} al
            {{ formatReportDate(data.to) }}
          </p>
        </article>
        <article class="report-view__metric">
          <h3>Monto vendido</h3>
          <strong>{{ format(data.totalAmount) }}</strong>
          <p>
            IVA incluido ·
            {{ plural(data.productsWithSales, "producto", "productos") }}
          </p>
        </article>
        <article class="report-view__metric">
          <h3>Activos sin ventas</h3>
          <strong :class="{ 'idle-alert': data.idle.length }">{{
            data.idle.length
          }}</strong>
          <p>En los últimos {{ plural(data.days, "día", "días") }}</p>
        </article>
      </div>

      <div class="top-grid">
        <section
          v-for="top in tops"
          :key="top.id"
          class="report-view__panel"
          :aria-labelledby="top.id"
        >
          <div class="report-view__panel-header">
            <h3 :id="top.id">{{ top.title }}</h3>
          </div>
          <p v-if="!top.rows.length" class="report-view__empty">
            No hay ventas en este período.
          </p>
          <div
            v-else
            class="report-view__table-scroll"
            role="region"
            :aria-label="top.title"
            tabindex="0"
          >
            <table class="report-view__table">
              <thead>
                <tr>
                  <th scope="col" class="report-view__numeric">#</th>
                  <th scope="col">Producto</th>
                  <th scope="col" class="report-view__numeric">Unidades</th>
                  <th scope="col" class="report-view__numeric">Monto</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in top.rows" :key="row.code">
                  <td class="report-view__numeric top-rank">{{ index + 1 }}</td>
                  <th scope="row">
                    <strong>{{ row.name }}</strong
                    ><small
                      >{{ row.code }} · {{ row.family
                      }}<template v-if="row.deleted">
                        · Producto eliminado</template
                      ></small
                    >
                  </th>
                  <td
                    class="report-view__numeric"
                    :class="{ 'report-view__total': top.measure === 'units' }"
                  >
                    {{ row.units }}
                  </td>
                  <td
                    class="report-view__numeric"
                    :class="{ 'report-view__total': top.measure === 'amount' }"
                  >
                    {{ format(row.amount) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section class="report-view__panel" aria-labelledby="idle-products">
        <div class="report-view__panel-header">
          <div>
            <h3 id="idle-products">
              Productos activos sin ventas en los últimos
              {{ plural(data.days, "día", "días") }}
            </h3>
            <p class="report-view__intro">
              Sin ventas desde el {{ formatReportDate(data.since) }} hasta hoy ·
              {{ plural(idle.length, "producto", "productos") }}
            </p>
          </div>
          <AdminSearchField
            v-model="search"
            label="Buscar por nombre o código"
            placeholder="Buscar por nombre o código"
          />
        </div>
        <p v-if="!visible.length" class="report-view__empty">
          {{
            search.trim()
              ? "No encontramos productos con esa búsqueda."
              : "Todos los productos activos tuvieron ventas en este plazo."
          }}
        </p>
        <div
          v-else
          class="report-view__table-scroll"
          role="region"
          aria-label="Productos activos sin ventas"
          tabindex="0"
        >
          <table class="report-view__table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Familia</th>
                <th scope="col" class="report-view__numeric">Existencias</th>
                <th scope="col">Última venta</th>
                <th scope="col" class="report-view__numeric">
                  Días sin ventas
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in visible" :key="row.code">
                <th scope="row">
                  <strong>{{ row.name }}</strong
                  ><small>{{ row.code }}</small>
                </th>
                <td>{{ row.family }}</td>
                <td class="report-view__numeric">{{ row.stock }}</td>
                <td>
                  <span
                    v-if="!row.lastSale"
                    class="report-view__tag report-view__tag--warning"
                    >Nunca vendido</span
                  >
                  <template v-else>{{
                    formatReportDate(row.lastSale)
                  }}</template>
                </td>
                <td class="report-view__numeric report-view__total">
                  {{ row.daysWithoutSales ?? "—" }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <AdminPagination v-model="page" :total-pages="totalPages" />
      </section>

      <p class="top-note">
        Solo cuentan los pedidos no cancelados. El top usa el rango Desde–Hasta;
        la lista de productos sin ventas mira los últimos días indicados hasta
        hoy, sin importar el rango. Un producto activo es uno que se muestra en
        la tienda: está activo y su familia también.
      </p>
    </template>
  </section>
</template>

<style src="~/assets/css/admin-report-view.css"></style>

<style scoped>
.top-filters {
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
}
.form-error {
  grid-column: 1 / -1;
}
.top-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-5);
  align-items: start;
}
.product-chart__list {
  display: grid;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.product-chart__label {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-1);
  font-size: var(--font-size-sm);
}
.product-chart__label span {
  overflow-wrap: anywhere;
}
.product-chart__label strong {
  flex: none;
  color: var(--jogo-purple);
  font-variant-numeric: tabular-nums;
}
.product-chart__track {
  height: 8px;
  overflow: hidden;
  background: var(--jogo-lavender);
  border-radius: var(--radius-full);
}
.product-chart__bar {
  display: block;
  height: 100%;
  background: var(--jogo-purple);
  border-radius: inherit;
}
.report-view__table .top-rank {
  width: 1%;
  color: var(--jogo-muted);
  font-weight: var(--font-weight-semibold);
}
.report-view__metric .idle-alert {
  color: var(--color-warning);
}
.top-note {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--jogo-surface);
  color: var(--jogo-muted);
  font-size: var(--font-size-xs);
  line-height: 1.6;
}
@media (max-width: 1100px) {
  .top-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 768px) {
  .top-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 400px) {
  .top-filters {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
