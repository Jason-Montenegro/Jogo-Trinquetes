<script setup lang="ts">
type Inventory = {
  from: string;
  to: string;
  historyAvailable: boolean;
  rows: {
    code: string;
    name: string;
    family: string;
    startQuantity: number;
    startValue: number;
    quantity: number;
    minimum: number;
    unitCost: number;
    value: number;
    lowStock: boolean;
    deleted: boolean;
  }[];
  families: { family: string; startValue: number; value: number }[];
  startTotal: number;
  total: number;
};

const api = useApi();
const route = useRoute();
const router = useRouter();
const defaults = defaultReportRange();
const today = defaults.to;
const query = (name: string) =>
  typeof route.query[name] === "string" ? route.query[name] : undefined;
const applied = computed(() => ({
  from: query("from") ?? defaults.from,
  to: query("to") ?? defaults.to,
}));
const filters = reactive({ ...applied.value });
const search = ref("");
const allFamilies = "Todas las familias";
const family = ref(allFamilies);
const onlyLow = ref(false);
const page = ref(1);
const pageSize = 12;
const formError = ref("");
watch(applied, (value) => {
  Object.assign(filters, value);
  page.value = 1;
});
const { data, status, error, refresh } = await useAsyncData(
  "inventory-value",
  () =>
    api<Inventory>("/admin/reports/inventory-value", {
      query: applied.value,
    }),
  { watch: [applied] },
);
const families = computed(() =>
  [...(data.value?.families ?? [])].sort(
    (left, right) => right.value - left.value,
  ),
);
const lowStockCount = computed(
  () => data.value?.rows.filter((row) => row.lowStock).length ?? 0,
);
const rows = computed(() => {
  const term = search.value.trim().toLowerCase();
  return (
    data.value?.rows.filter(
      (row) =>
        (!onlyLow.value || row.lowStock) &&
        (family.value === allFamilies || row.family === family.value) &&
        (row.name.toLowerCase().includes(term) ||
          row.code.toLowerCase().includes(term)),
    ) ?? []
  );
});
const totalPages = computed(() =>
  Math.max(1, Math.ceil(rows.value.length / pageSize)),
);
const visible = computed(() =>
  rows.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);
const format = (value: number) => formatPrice(toColones(value));
const change = computed(() =>
  data.value ? data.value.total - data.value.startTotal : 0,
);
const formatChange = (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : ""}${format(Math.abs(value))}`;
const replenishment = (row: Inventory["rows"][number]) =>
  row.deleted ? "Eliminado" : row.lowStock ? "Reponer" : "Al día";
const exportRows = computed(() =>
  (data.value?.rows ?? []).map((row) => [
    row.code,
    row.name,
    row.family,
    row.startQuantity,
    toColones(row.startValue),
    row.quantity,
    row.minimum,
    toColones(row.unitCost),
    toColones(row.value),
    replenishment(row),
  ]),
);
async function applyDate() {
  formError.value = "";
  if (!filters.from || !filters.to || filters.from > filters.to) {
    formError.value = "Elegí un rango de fechas válido.";
    return;
  }
  page.value = 1;
  if (filters.from === applied.value.from && filters.to === applied.value.to)
    await refresh();
  else await router.replace({ query: { from: filters.from, to: filters.to } });
}
watch([search, family, onlyLow], () => {
  page.value = 1;
});
</script>

<template>
  <section class="report-view">
    <header class="report-view__header">
      <h2>Inventario valorizado</h2>
      <p>
        Compará el valor del inventario al inicio y al cierre del período y
        revisá los productos que necesitaban reposición al cierre.
      </p>
    </header>
    <AdminReportsTabs />
    <form class="report-view__filters" novalidate @submit.prevent="applyDate">
      <AdminFormTextField
        v-model="filters.from"
        label="Desde"
        type="date"
        :max="filters.to || today"
      />
      <AdminFormTextField
        v-model="filters.to"
        label="Hasta"
        type="date"
        :min="filters.from || undefined"
        :max="today"
      />
      <AdminButton type="submit" :disabled="status === 'pending'"
        >Generar reporte</AdminButton
      >
      <p v-if="formError" class="report-view__error form-error" role="alert">
        {{ formError }}
      </p>
    </form>
    <AdminNotice v-if="status === 'pending'"
      >Consultando el inventario…</AdminNotice
    >
    <p v-else-if="error" class="report-view__error" role="alert">
      {{ reportErrorMessage(error) }}
    </p>
    <template v-else-if="data">
      <p v-if="!data.historyAvailable" class="report-view__empty">
        No hay historial de inventario registrado hasta
        {{ formatReportDate(applied.to) }}.
      </p>
      <template v-else>
        <AdminReportsExport
          filename="inventario-valorizado.csv"
          :headers="[
            'Código',
            'Producto',
            'Familia',
            'Existencias iniciales',
            'Valor inicial (CRC)',
            'Existencias finales',
            'Mínimo',
            'Costo unitario (CRC)',
            'Valor final (CRC)',
            'Reposición',
          ]"
          :rows="exportRows"
        />
        <div class="report-view__metrics">
          <article class="report-view__metric report-view__metric--primary">
            <h3>Valor al cierre</h3>
            <strong>{{ format(data.total) }}</strong>
            <p>El costo incluye la importación.</p>
            <p>Estado al {{ formatReportDate(applied.to) }}</p>
          </article>
          <article class="report-view__metric">
            <h3>Valor al inicio</h3>
            <strong>{{ format(data.startTotal) }}</strong>
            <p>Estado al comenzar el {{ formatReportDate(applied.from) }}</p>
          </article>
          <article class="report-view__metric">
            <h3>Variación del período</h3>
            <strong>{{ formatChange(change) }}</strong>
            <p>
              {{ data.rows.length }}
              {{ data.rows.length === 1 ? "producto" : "productos" }} con
              inventario
            </p>
          </article>
          <article class="report-view__metric">
            <h3>Por reponer</h3>
            <strong :class="{ 'inventory-alert': lowStockCount }">{{
              lowStockCount
            }}</strong>
            <p>Por debajo de su mínimo</p>
          </article>
        </div>

        <section
          v-if="families.length"
          class="report-view__panel"
          aria-labelledby="inventory-families"
        >
          <div class="report-view__panel-header">
            <h3 id="inventory-families">Valor por familia</h3>
          </div>
          <ul class="family-values">
            <li v-for="entry in families" :key="entry.family">
              <span>{{ entry.family }}</span>
              <strong>{{ format(entry.value) }}</strong>
              <small>Al inicio: {{ format(entry.startValue) }}</small>
              <progress
                :value="entry.value"
                :max="data.total || 1"
                :aria-label="`Participación de ${entry.family} en el inventario`"
              />
            </li>
          </ul>
        </section>

        <section
          class="report-view__panel"
          aria-labelledby="inventory-products"
        >
          <div class="report-view__panel-header">
            <div>
              <h3 id="inventory-products">Detalle por producto</h3>
              <p class="report-view__intro">
                {{ rows.length }}
                {{ rows.length === 1 ? "producto" : "productos" }}
              </p>
            </div>
            <AdminFormCheckbox
              v-model="onlyLow"
              label="Solo productos por reponer"
            />
          </div>
          <div class="report-view__toolbar inventory-toolbar">
            <AdminSearchField
              v-model="search"
              label="Buscar por nombre o código"
              placeholder="Buscar por nombre o código"
            />
            <AdminFormSelect
              v-model="family"
              label="Familia"
              placeholder="Elegí una familia"
              :options="[allFamilies, ...families.map((entry) => entry.family)]"
            />
          </div>
          <p v-if="!visible.length" class="report-view__empty">
            {{
              onlyLow
                ? "No hay alertas de reposición para estos filtros."
                : "No hay productos para estos filtros."
            }}
          </p>
          <div
            v-else
            class="report-view__table-scroll"
            role="region"
            aria-label="Detalle del inventario"
            tabindex="0"
          >
            <table class="report-view__table">
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Familia</th>
                  <th scope="col" class="report-view__numeric">
                    Existencias iniciales
                  </th>
                  <th scope="col" class="report-view__numeric">
                    Valor inicial
                  </th>
                  <th scope="col" class="report-view__numeric">
                    Existencias finales
                  </th>
                  <th scope="col" class="report-view__numeric">Mínimo</th>
                  <th scope="col" class="report-view__numeric">
                    Costo unitario
                  </th>
                  <th scope="col" class="report-view__numeric">Valor final</th>
                  <th scope="col">Reposición</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in visible" :key="row.code">
                  <th scope="row">
                    <strong>{{ row.name }}</strong
                    ><small>{{ row.code }}</small>
                  </th>
                  <td>{{ row.family }}</td>
                  <td class="report-view__numeric">{{ row.startQuantity }}</td>
                  <td class="report-view__numeric">
                    {{ format(row.startValue) }}
                  </td>
                  <td class="report-view__numeric">{{ row.quantity }}</td>
                  <td class="report-view__numeric">{{ row.minimum }}</td>
                  <td class="report-view__numeric">
                    {{ format(row.unitCost) }}
                  </td>
                  <td class="report-view__numeric report-view__total">
                    {{ format(row.value) }}
                  </td>
                  <td>
                    <span
                      class="report-view__tag"
                      :class="{ 'report-view__tag--warning': row.lowStock }"
                    >
                      {{ replenishment(row) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <AdminPagination v-model="page" :total-pages="totalPages" />
        </section>
      </template>
    </template>
  </section>
</template>

<style src="~/assets/css/admin-report-view.css"></style>

<style scoped>
.report-view__metric .inventory-alert {
  color: var(--color-warning);
}
.family-values {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 235px), 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.family-values li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background: var(--jogo-surface);
  font-size: var(--font-size-sm);
}
.family-values span {
  overflow-wrap: anywhere;
}
.family-values strong {
  color: var(--jogo-purple);
  font-weight: var(--font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.family-values small {
  grid-column: 1 / -1;
  color: var(--jogo-muted);
  font-variant-numeric: tabular-nums;
}
.family-values progress {
  grid-column: 1 / -1;
  width: 100%;
  height: 6px;
  border: 0;
  border-radius: var(--radius-full);
  background: var(--jogo-lavender);
  accent-color: var(--jogo-purple);
}
.family-values progress::-webkit-progress-bar {
  border-radius: var(--radius-full);
  background: var(--jogo-lavender);
}
.family-values progress::-webkit-progress-value {
  border-radius: var(--radius-full);
  background: var(--jogo-purple);
}
.family-values progress::-moz-progress-bar {
  border-radius: var(--radius-full);
  background: var(--jogo-purple);
}
.inventory-toolbar {
  align-items: end;
  justify-content: flex-start;
}
.inventory-toolbar > * {
  flex: 1 1 210px;
}
</style>
