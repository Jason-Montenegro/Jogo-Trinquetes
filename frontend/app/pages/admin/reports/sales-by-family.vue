<script lang="ts" setup>
import type {
  ApiSalesByFamilyReport,
  HorizontalBarRow,
} from "~/utils/apiReports";

definePageMeta({
  layout: "admin",
  name: "AdminReportsSalesByFamily",
  middleware: "admin",
});

const route = useRoute();
const router = useRouter();
const api = useApi();

// the report shown comes from the URL, so it survives a reload and can be shared
const defaults = defaultReportRange();
const queryText = (value: unknown) => (typeof value === "string" ? value : "");
const applied = computed(() => ({
  from: queryText(route.query.from) || defaults.from,
  to: queryText(route.query.to) || defaults.to,
}));

const form = reactive({ ...applied.value });
watch(applied, (value) => Object.assign(form, value));
const formError = ref("");

const {
  data: report,
  error,
  status,
} = await useAsyncData(
  "admin-report-sales-by-family",
  () =>
    api<ApiSalesByFamilyReport>("/admin/reports/sales-by-family", {
      query: applied.value,
    }),
  { watch: [applied] },
);

const colones = (usd: number) => formatPrice(toColones(usd));
const hasSales = computed(() => (report.value?.totalAmount ?? 0) > 0);

// the same rows, in the table's order, for the amount and the units charts:
// two scales, so two charts side by side instead of one with two axes
const familyBars = computed(() => {
  const families = report.value?.families ?? [];
  const row = (
    family: (typeof families)[number],
    value: number,
    valueText: string,
    details: string[],
  ): HorizontalBarRow => ({
    key: familyLabel(family.name),
    label: familyLabel(family.name),
    value,
    valueText,
    details: [...details, `${formatPercent(family.share)} del período`],
  });
  const units = (count: number) =>
    `${count} ${count === 1 ? "unidad" : "unidades"}`;
  return {
    amount: families.map((family) =>
      row(
        family,
        toColones(family.amount),
        formatColonesCompact(toColones(family.amount)),
        [colones(family.amount), units(family.units)],
      ),
    ),
    units: families.map((family) =>
      row(family, family.units, String(family.units), [
        units(family.units),
        colones(family.amount),
      ]),
    ),
  };
});
const exportRows = computed(() =>
  (report.value?.families ?? []).map((family) => [
    familyLabel(family.name),
    toColones(family.amount),
    family.units,
    family.share,
  ]),
);

// the families that sold, each in a lighter purple than the one before;
// the lines without a family take a neutral color
const segments = computed(() => {
  const sold = (report.value?.families ?? []).filter(
    (family) => family.amount > 0,
  );
  const named = sold.filter((family) => family.name !== null).length;
  return sold.map((family, index) => ({
    ...family,
    label: familyLabel(family.name),
    color:
      family.name === null
        ? "color-mix(in srgb, var(--jogo-muted) 25%, var(--jogo-white))"
        : `color-mix(in srgb, var(--jogo-purple) ${
            named > 1 ? Math.round(100 - (index * 65) / (named - 1)) : 100
          }%, var(--jogo-white))`,
  }));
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
  router.replace({ query: { ...form } });
}
</script>

<template>
  <div class="sales-report">
    <header class="sales-report__header">
      <h2 class="sales-report__title">Reportes</h2>
      <p class="sales-report__subtitle">
        Analiza el comportamiento de ventas de la tienda por familia.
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
        filename="ventas-por-familia.csv"
        :headers="[
          'Familia',
          'Monto vendido (CRC)',
          'Unidades vendidas',
          'Participación (%)',
        ]"
        :rows="exportRows"
      />
      <div class="report-kpis" :aria-busy="status === 'pending'">
        <article class="report-kpi">
          <h3 class="report-kpi__label">Monto vendido</h3>
          <p class="report-kpi__value">{{ colones(report.totalAmount) }}</p>
          <p class="report-kpi__detail">
            {{ formatReportDate(report.from) }} –
            {{ formatReportDate(report.to) }}
          </p>
        </article>
        <article class="report-kpi">
          <h3 class="report-kpi__label">Unidades vendidas</h3>
          <p class="report-kpi__value">{{ report.totalUnits }}</p>
          <p class="report-kpi__detail">Todas las familias</p>
        </article>
        <article class="report-kpi report-kpi--secondary">
          <h3 class="report-kpi__label">Familias con ventas</h3>
          <p class="report-kpi__value">{{ report.familiesWithSales }}</p>
          <p class="report-kpi__detail">
            De {{ report.activeFamilies }}
            {{
              report.activeFamilies === 1
                ? "familia activa"
                : "familias activas"
            }}
          </p>
        </article>
      </div>

      <p v-if="!hasSales" class="family-share__empty">
        No hay ventas en el período seleccionado.
      </p>

      <template v-else>
        <section class="family-share" aria-labelledby="family-share-title">
          <h3 id="family-share-title" class="family-share__title">
            <span class="family-share__title-long"
              >Participación sobre el total del período</span
            >
            <span class="family-share__title-short"
              >Participación del período</span
            >
          </h3>
          <div class="family-share__bar" aria-hidden="true">
            <span
              v-for="segment in segments"
              :key="segment.label"
              class="family-share__segment"
              :style="{ width: `${segment.share}%`, background: segment.color }"
            />
          </div>
          <ul class="family-share__legend">
            <li
              v-for="segment in segments"
              :key="segment.label"
              class="family-share__item"
            >
              <span
                class="family-share__swatch"
                :style="{ background: segment.color }"
                aria-hidden="true"
              />
              <span class="family-share__name">{{ segment.label }}</span>
              <span class="family-share__value">{{
                formatPercent(segment.share)
              }}</span>
            </li>
          </ul>
        </section>

        <section class="family-bars" aria-labelledby="family-bars-title">
          <h3 id="family-bars-title" class="family-share__title">
            Monto y unidades por familia
          </h3>
          <div class="family-bars__charts">
            <AdminReportsHorizontalBars
              title="Monto vendido"
              label="Monto vendido por familia"
              :rows="familyBars.amount"
              :format-tick="formatColonesCompact"
            />
            <AdminReportsHorizontalBars
              title="Unidades vendidas"
              label="Unidades vendidas por familia"
              :rows="familyBars.units"
              :format-tick="(value: number) => String(value)"
            />
          </div>
        </section>

        <div class="report-table-wrapper">
          <table class="report-table">
            <thead>
              <tr>
                <th scope="col">Familia</th>
                <th scope="col" class="report-table__number">Monto vendido</th>
                <th scope="col" class="report-table__number">
                  Unidades vendidas
                </th>
                <th scope="col">Participación</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="family in report.families"
                :key="familyLabel(family.name)"
              >
                <th scope="row">
                  <span class="report-table__period">{{
                    familyLabel(family.name)
                  }}</span>
                </th>
                <td class="report-table__number report-table__amount">
                  {{ colones(family.amount) }}
                </td>
                <td class="report-table__number">{{ family.units }}</td>
                <td>
                  <span class="family-share__meter">
                    <span class="family-share__track" aria-hidden="true">
                      <span
                        class="family-share__fill"
                        :style="{ width: `${family.share}%` }"
                      />
                    </span>
                    {{ formatPercent(family.share) }}
                  </span>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total del período</th>
                <td class="report-table__number">
                  {{ colones(report.totalAmount) }}
                </td>
                <td class="report-table__number">{{ report.totalUnits }}</td>
                <td>{{ formatPercent(100) }}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <ul class="report-cards">
          <li
            v-for="family in report.families"
            :key="familyLabel(family.name)"
            class="report-card"
          >
            <div class="report-card__header">
              <h4 class="report-table__period">
                {{ familyLabel(family.name) }}
              </h4>
              <span class="family-share__badge">{{
                formatPercent(family.share)
              }}</span>
            </div>
            <dl class="report-card__data">
              <div>
                <dt>Monto vendido</dt>
                <dd class="report-table__amount">
                  {{ colones(family.amount) }}
                </dd>
              </div>
              <div>
                <dt>Unidades vendidas</dt>
                <dd>{{ family.units }}</dd>
              </div>
              <div>
                <dt>Participación</dt>
                <dd>{{ formatPercent(family.share) }}</dd>
              </div>
            </dl>
          </li>
          <li class="report-card family-share__total">
            <div class="report-card__header">
              <h4 class="report-table__period">Total del período</h4>
            </div>
            <dl class="report-card__data">
              <div>
                <dt>Monto vendido</dt>
                <dd class="report-table__amount">
                  {{ colones(report.totalAmount) }}
                </dd>
              </div>
              <div>
                <dt>Unidades vendidas</dt>
                <dd>{{ report.totalUnits }}</dd>
              </div>
              <div>
                <dt>Participación</dt>
                <dd>{{ formatPercent(100) }}</dd>
              </div>
            </dl>
          </li>
        </ul>
      </template>

      <p class="sales-report__note">
        Participación = monto vendido de la familia ÷ monto vendido del período.
        Cada venta cuenta para la familia que tenía el producto cuando se
        vendió; los pedidos cancelados no se cuentan. «Sin categoría» reúne las
        ventas registradas antes de que se guardara la familia de cada pedido.
      </p>
    </template>
  </div>
</template>

<style scoped src="~/assets/css/admin-sales-report.css"></style>

<style scoped>
.family-share {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: 24px;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.family-share__title {
  font-size: 20px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.family-share__title-short {
  display: none;
}

.family-share__bar {
  display: flex;
  height: 20px;
  overflow: hidden;
  background-color: var(--jogo-lavender);
  border-radius: 999px;
}

.family-share__segment {
  height: 100%;
}

.family-share__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  list-style: none;
  font-size: 14px;
  color: var(--jogo-text);
}

.family-share__item {
  display: flex;
  align-items: center;
}

.family-share__value::before {
  content: "\00a0·\00a0";
}

.family-share__swatch {
  flex: none;
  width: 12px;
  height: 12px;
  margin-right: var(--space-2);
  border-radius: 3px;
}

.family-share__meter {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  white-space: nowrap;
}

.family-share__track {
  display: block;
  width: 160px;
  height: 8px;
  overflow: hidden;
  background-color: var(--jogo-lavender);
  border-radius: 999px;
}

.family-share__fill {
  display: block;
  height: 100%;
  background-color: var(--jogo-purple);
}

.family-share__badge {
  padding: 2px 10px;
  background-color: var(--jogo-lavender);
  border-radius: 999px;
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
  white-space: nowrap;
}

.family-bars {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: 24px;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.family-bars__charts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6, 32px);
}

.family-share__empty {
  padding: var(--space-5);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  font-size: 15px;
  color: var(--jogo-muted);
  text-align: center;
}

@media (max-width: 768px) {
  .family-share {
    padding: 20px;
  }

  .family-share__title {
    font-size: 18px;
  }

  .family-bars {
    padding: 20px;
  }

  .family-bars__charts {
    grid-template-columns: minmax(0, 1fr);
  }

  .family-share__title-long {
    display: none;
  }

  .family-share__title-short {
    display: inline;
  }

  .family-share__legend {
    flex-direction: column;
  }

  .family-share__name {
    flex: 1;
  }

  .family-share__value {
    font-weight: var(--font-weight-semibold);
  }

  .family-share__value::before {
    content: none;
  }

  .family-share__total {
    background-color: var(--jogo-surface);
  }
}
</style>
