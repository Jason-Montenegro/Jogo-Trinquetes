<script setup lang="ts">
type Matrix = {
  families: string[];
  rows: { username: string; name: string; amounts: number[]; total: number }[];
  totals: number[];
  total: number;
};

const api = useApi();
const route = useRoute();
const router = useRouter();
const defaults = defaultReportRange();
const applied = computed(() => ({
  from: typeof route.query.from === "string" ? route.query.from : defaults.from,
  to: typeof route.query.to === "string" ? route.query.to : defaults.to,
}));
const dates = reactive({ ...applied.value });
const page = ref(1);
const search = ref("");
const pageSize = 12;
const formError = ref("");

watch(applied, (range) => {
  Object.assign(dates, range);
  page.value = 1;
});
watch(search, () => {
  page.value = 1;
});

const { data, status, error, refresh } = await useAsyncData(
  "client-family",
  () => api<Matrix>("/admin/reports/client-family", { query: applied.value }),
  { watch: [applied] },
);

const customersWithSales = computed(
  () => data.value?.rows.filter((row) => row.total > 0).length ?? 0,
);
const exportRows = computed(() =>
  (data.value?.rows ?? []).map((row) => [
    row.username,
    row.name,
    ...row.amounts.map(toColones),
    toColones(row.total),
  ]),
);
const filtered = computed(() => {
  const term = search.value.trim().toLowerCase();
  return (
    data.value?.rows.filter(
      (row) =>
        row.name.toLowerCase().includes(term) ||
        row.username.toLowerCase().includes(term),
    ) ?? []
  );
});
const totalPages = computed(() =>
  Math.max(1, Math.ceil(filtered.value.length / pageSize)),
);
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);
const format = (value: number) => formatPrice(toColones(value));

async function applyDates() {
  formError.value = "";
  if (!dates.from || !dates.to || dates.from > dates.to) {
    formError.value = "Elegí un rango de fechas válido.";
    return;
  }
  page.value = 1;
  if (dates.from === applied.value.from && dates.to === applied.value.to) {
    await refresh();
  } else {
    await router.replace({ query: { ...dates } });
  }
}
</script>

<template>
  <section class="report-view">
    <header class="report-view__header">
      <h2>Ventas por cliente y familia</h2>
      <p>
        Consultá cuánto compró cada cliente en las familias del catálogo durante
        el período elegido.
      </p>
    </header>
    <AdminReportsTabs />

    <form class="report-view__filters" novalidate @submit.prevent="applyDates">
      <AdminFormTextField
        v-model="dates.from"
        label="Desde"
        type="date"
        :max="dates.to || undefined"
      />
      <AdminFormTextField
        v-model="dates.to"
        label="Hasta"
        type="date"
        :min="dates.from || undefined"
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
        filename="ventas-cliente-familia.csv"
        :headers="[
          'Usuario',
          'Cliente',
          ...data.families,
          'Total (CRC)',
        ]"
        :rows="exportRows"
      />
      <div class="report-view__metrics">
        <article class="report-view__metric report-view__metric--primary">
          <h3>Monto vendido</h3>
          <strong>{{ format(data.total) }}</strong>
          <p>
            {{ formatReportDate(applied.from) }} al
            {{ formatReportDate(applied.to) }}
          </p>
        </article>
        <article class="report-view__metric">
          <h3>Clientes con ventas</h3>
          <strong>{{ customersWithSales }}</strong>
        </article>
        <article class="report-view__metric">
          <h3>Familias del reporte</h3>
          <strong>{{ data.families.length }}</strong>
        </article>
      </div>
      <section class="report-view__panel" aria-labelledby="matrix-title">
        <div class="report-view__panel-header">
          <div>
            <h3 id="matrix-title">Matriz de ventas</h3>
            <p class="report-view__intro">
              Los totales corresponden al período completo.
            </p>
          </div>
          <AdminSearchField
            v-model="search"
            label="Buscar cliente"
            placeholder="Buscar cliente"
          />
        </div>
        <p v-if="!visible.length" class="report-view__empty">
          {{
            search.trim()
              ? "No encontramos clientes con esa búsqueda."
              : "No hay clientes registrados."
          }}
        </p>
        <div
          v-else
          class="report-view__table-scroll"
          role="region"
          aria-label="Matriz de ventas por cliente y familia"
          tabindex="0"
        >
          <table class="report-view__table matrix-table">
            <thead>
              <tr>
                <th scope="col">Cliente</th>
                <th
                  v-for="family in data.families"
                  :key="family"
                  scope="col"
                  class="report-view__numeric"
                >
                  {{ family }}
                </th>
                <th scope="col" class="report-view__numeric">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in visible" :key="row.username">
                <th scope="row">
                  <strong>{{ row.name }}</strong
                  ><small>{{ row.username }}</small>
                </th>
                <td
                  v-for="(value, index) in row.amounts"
                  :key="index"
                  class="report-view__numeric"
                >
                  {{ format(value) }}
                </td>
                <td class="report-view__numeric report-view__total">
                  {{ format(row.total) }}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total del período</th>
                <td
                  v-for="(value, index) in data.totals"
                  :key="index"
                  class="report-view__numeric report-view__total"
                >
                  {{ format(value) }}
                </td>
                <td class="report-view__numeric report-view__total">
                  {{ format(data.total) }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <AdminPagination v-model="page" :total-pages="totalPages" />
      </section>
    </template>
  </section>
</template>

<style src="~/assets/css/admin-report-view.css"></style>

<style scoped>
.form-error {
  grid-column: 1 / -1;
}
.matrix-table tr > :first-child {
  position: sticky;
  left: 0;
  z-index: 1;
  box-shadow: 1px 0 var(--jogo-border);
}
</style>
