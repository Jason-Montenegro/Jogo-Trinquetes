<script setup lang="ts">
import type { HorizontalBarRow } from "~/utils/apiReports";

type Margin = {
  sale: number;
  cost: number;
  profit: number;
  margin: number | null;
  configured: number | null;
};
type Report = {
  families: (Margin & { family: string })[];
  products: (Margin & { code: string; name: string; family: string })[];
  total: Margin;
};

const api = useApi();
const route = useRoute();
const router = useRouter();
const defaults = defaultReportRange();
const allFamilies = "Todas las familias";
const query = (name: string) =>
  typeof route.query[name] === "string" ? route.query[name] : undefined;
const applied = computed(() => ({
  from: query("from") ?? defaults.from,
  to: query("to") ?? defaults.to,
  family: query("family") ?? allFamilies,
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
  "margin-by-family",
  () =>
    api<Report>("/admin/reports/margin", {
      query: { from: applied.value.from, to: applied.value.to },
    }),
  { watch: [() => applied.value.from, () => applied.value.to] },
);

const familyOptions = computed(() => [
  allFamilies,
  ...(data.value?.families.map((row) => row.family).sort() ?? []),
]);
const isAll = computed(() => applied.value.family === allFamilies);
const families = computed(
  () =>
    data.value?.families.filter(
      (row) => isAll.value || row.family === applied.value.family,
    ) ?? [],
);
const summary = computed<Margin | undefined>(() =>
  isAll.value ? data.value?.total : families.value[0],
);
const products = computed(() => {
  const term = search.value.trim().toLowerCase();
  return (
    data.value?.products.filter(
      (row) =>
        (isAll.value || row.family === applied.value.family) &&
        (row.name.toLowerCase().includes(term) ||
          row.code.toLowerCase().includes(term)),
    ) ?? []
  );
});
const totalPages = computed(() =>
  Math.max(1, Math.ceil(products.value.length / pageSize)),
);
const visible = computed(() =>
  products.value.slice((page.value - 1) * pageSize, page.value * pageSize),
);
const exportRows = computed(() => [
  ...families.value.map((row) => [
    "Familia",
    row.family,
    null,
    row.family,
    toColones(row.sale),
    toColones(row.cost),
    toColones(row.profit),
    row.margin,
    row.configured,
  ]),
  ...products.value.map((row) => [
    "Producto",
    row.name,
    row.code,
    row.family,
    toColones(row.sale),
    toColones(row.cost),
    toColones(row.profit),
    row.margin,
    row.configured,
  ]),
]);

const format = (value: number) => formatPrice(toColones(value));
const percent = (value: number | null) =>
  value === null ? "—" : `${value.toFixed(1).replace(".", ",")} %`;

// Difference in percentage points, rounded like the values shown.
function comparison(row: Margin) {
  if (row.configured === null)
    return { text: "Sin porcentaje configurado", tone: "neutral" };
  if (row.margin === null)
    return { text: "Sin costo registrado", tone: "neutral" };
  const points =
    Math.round(row.margin * 10) / 10 - Math.round(row.configured * 10) / 10;
  const text = Math.abs(points).toFixed(1).replace(".", ",");
  if (Math.abs(points) < 0.05)
    return { text: "= Igual a lo configurado", tone: "equal" };
  return points < 0
    ? { text: `▼ ${text} pts bajo lo configurado`, tone: "below" }
    : { text: `▲ ${text} pts sobre lo configurado`, tone: "above" };
}

// every family, highest margin first, against the margin configured for it;
// choosing one family keeps the others in gray for comparison
const marginBars = computed<HorizontalBarRow[]>(() =>
  [...(data.value?.families ?? [])]
    .sort(
      (left, right) =>
        (right.margin ?? -Infinity) - (left.margin ?? -Infinity) ||
        left.family.localeCompare(right.family),
    )
    .map((row) => ({
      key: row.family,
      label: row.family,
      value: row.margin,
      valueText: row.margin === null ? "Sin costo" : percent(row.margin),
      target: row.configured,
      details: [
        `Configurado: ${percent(row.configured)}`,
        comparison(row).text,
        `Utilidad: ${format(row.profit)}`,
      ],
      muted: !isAll.value && row.family !== applied.value.family,
    })),
);

async function applyFilters() {
  formError.value = "";
  if (!filters.from || !filters.to || filters.from > filters.to) {
    formError.value = "Elegí un rango de fechas válido.";
    return;
  }
  page.value = 1;
  const next = {
    from: filters.from,
    to: filters.to,
    ...(filters.family === allFamilies ? {} : { family: filters.family }),
  };
  if (filters.from === applied.value.from && filters.to === applied.value.to) {
    if (filters.family === applied.value.family) await refresh();
    else await router.replace({ query: next });
  } else {
    await router.replace({ query: next });
  }
}
</script>

<template>
  <section class="report-view">
    <header class="report-view__header">
      <h2>Margen de ganancia</h2>
      <p>
        Compará el margen obtenido en cada familia y producto con el porcentaje
        de ganancia configurado en su familia.
      </p>
    </header>
    <AdminReportsTabs />

    <form
      class="report-view__filters margin-filters"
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
      <AdminFormSelect
        v-model="filters.family"
        label="Familia"
        placeholder="Elegí una familia"
        :options="familyOptions"
      />
      <AdminButton type="submit" :disabled="status === 'pending'"
        >Generar reporte</AdminButton
      >
      <p v-if="formError" class="report-view__error form-error" role="alert">
        {{ formError }}
      </p>
    </form>

    <AdminNotice v-if="status === 'pending'"
      >Calculando los márgenes…</AdminNotice
    >
    <p v-else-if="error" class="report-view__error" role="alert">
      {{ reportErrorMessage(error) }}
    </p>
    <p v-else-if="data && !summary" class="report-view__empty">
      No hay ventas de {{ applied.family }} en este período.
    </p>
    <template v-else-if="data && summary">
      <AdminReportsExport
        filename="margen-de-ganancia.csv"
        :headers="[
          'Tipo',
          'Nombre',
          'Código',
          'Familia',
          'Venta (CRC)',
          'Costo (CRC)',
          'Utilidad (CRC)',
          'Margen (%)',
          'Configurado (%)',
        ]"
        :rows="exportRows"
      />
      <div class="report-view__metrics">
        <article class="report-view__metric report-view__metric--primary">
          <h3>Venta</h3>
          <strong>{{ format(summary.sale) }}</strong>
          <p>
            {{ formatReportDate(applied.from) }} al
            {{ formatReportDate(applied.to) }}
          </p>
        </article>
        <article class="report-view__metric">
          <h3>Costo</h3>
          <strong>{{ format(summary.cost) }}</strong>
          <p>Costo unitario con importación × unidades</p>
        </article>
        <article class="report-view__metric">
          <h3>Utilidad</h3>
          <strong>{{ format(summary.profit) }}</strong>
          <p>
            {{ isAll ? "Margen general" : "Margen de la familia" }}
            {{ percent(summary.margin) }}
          </p>
        </article>
      </div>

      <section class="report-view__panel" aria-labelledby="margin-families">
        <div class="report-view__panel-header">
          <h3 id="margin-families">Margen por familia</h3>
        </div>
        <p v-if="!families.length" class="report-view__empty">
          No hay ventas en este período.
        </p>
        <AdminReportsHorizontalBars
          v-if="families.length"
          class="margin-chart"
          label="Margen obtenido y configurado por familia"
          value-name="Margen obtenido"
          target-name="Margen configurado"
          :rows="marginBars"
          :format-tick="formatPercentTick"
        />
        <div
          v-else
          class="report-view__table-scroll"
          role="region"
          aria-label="Margen por familia"
          tabindex="0"
        >
          <table class="report-view__table">
            <thead>
              <tr>
                <th scope="col">Familia</th>
                <th scope="col" class="report-view__numeric">Venta</th>
                <th scope="col" class="report-view__numeric">Costo</th>
                <th scope="col" class="report-view__numeric">Utilidad</th>
                <th scope="col" class="report-view__numeric">Margen</th>
                <th scope="col" class="report-view__numeric">Configurado</th>
                <th scope="col" class="margin-compare">Comparación</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in families" :key="row.family">
                <th scope="row">
                  <strong>{{ row.family }}</strong>
                </th>
                <td class="report-view__numeric">{{ format(row.sale) }}</td>
                <td class="report-view__numeric">{{ format(row.cost) }}</td>
                <td class="report-view__numeric">{{ format(row.profit) }}</td>
                <td class="report-view__numeric report-view__total">
                  {{ percent(row.margin) }}
                </td>
                <td class="report-view__numeric">
                  {{ percent(row.configured) }}
                </td>
                <td class="margin-compare">
                  <span
                    class="margin-tag"
                    :class="`margin-tag--${comparison(row).tone}`"
                    >{{ comparison(row).text }}</span
                  >
                </td>
              </tr>
            </tbody>
            <tfoot v-if="isAll && families.length > 1">
              <tr>
                <th scope="row">Total</th>
                <td class="report-view__numeric">
                  {{ format(data.total.sale) }}
                </td>
                <td class="report-view__numeric">
                  {{ format(data.total.cost) }}
                </td>
                <td class="report-view__numeric">
                  {{ format(data.total.profit) }}
                </td>
                <td class="report-view__numeric report-view__total">
                  {{ percent(data.total.margin) }}
                </td>
                <td />
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section class="report-view__panel" aria-labelledby="margin-products">
        <div class="report-view__panel-header">
          <div>
            <h3 id="margin-products">Margen por producto</h3>
            <p class="report-view__intro">
              {{ products.length }}
              {{ products.length === 1 ? "producto" : "productos" }}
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
              : "No hay ventas en este período."
          }}
        </p>
        <div
          v-else
          class="report-view__table-scroll"
          role="region"
          aria-label="Margen por producto"
          tabindex="0"
        >
          <table class="report-view__table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Familia</th>
                <th scope="col" class="report-view__numeric">Venta</th>
                <th scope="col" class="report-view__numeric">Costo</th>
                <th scope="col" class="report-view__numeric">Utilidad</th>
                <th scope="col" class="report-view__numeric">Margen</th>
                <th scope="col" class="report-view__numeric">Config.</th>
                <th scope="col" class="margin-compare">Comparación</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in visible" :key="`${row.code}-${row.family}`">
                <th scope="row">
                  <strong>{{ row.name }}</strong
                  ><small>{{ row.code }}</small>
                </th>
                <td>{{ row.family }}</td>
                <td class="report-view__numeric">{{ format(row.sale) }}</td>
                <td class="report-view__numeric">{{ format(row.cost) }}</td>
                <td class="report-view__numeric">{{ format(row.profit) }}</td>
                <td class="report-view__numeric report-view__total">
                  {{ percent(row.margin) }}
                </td>
                <td class="report-view__numeric">
                  {{ percent(row.configured) }}
                </td>
                <td class="margin-compare">
                  <span
                    class="margin-tag"
                    :class="`margin-tag--${comparison(row).tone}`"
                    >{{ comparison(row).text }}</span
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <AdminPagination v-model="page" :total-pages="totalPages" />
      </section>

      <p class="margin-note">
        Margen (%) = utilidad ÷ costo × 100, la misma base que el porcentaje de
        ganancia configurado en la familia. La venta usa el precio guardado en
        cada pedido sin IVA; costo y porcentaje configurado se conservan como
        estaban al vender, así que los cambios posteriores no reescriben este
        reporte. Los pedidos cancelados no se incluyen.
      </p>
    </template>
  </section>
</template>

<style src="~/assets/css/admin-report-view.css"></style>

<style scoped>
.margin-filters {
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
}
.form-error {
  grid-column: 1 / -1;
}
.report-view__table .margin-compare {
  text-align: right;
}
.margin-tag {
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
}
.margin-tag--below {
  background: var(--color-danger-subtle);
  color: var(--color-danger);
}
.margin-tag--equal {
  background: var(--color-success-subtle);
  color: var(--color-success);
}
.margin-tag--above {
  background: var(--jogo-lavender);
  color: var(--jogo-purple);
}
.margin-tag--neutral {
  background: var(--jogo-surface);
  color: var(--jogo-muted);
}
.margin-note {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--jogo-surface);
  color: var(--jogo-muted);
  font-size: var(--font-size-xs);
  line-height: 1.6;
}
@media (max-width: 768px) {
  .margin-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 400px) {
  .margin-filters {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
