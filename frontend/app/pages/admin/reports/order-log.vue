<script setup lang="ts">
import type { ApiOrderLogEntry, ApiOrderLogReport } from "~/utils/apiReports";
import { downloadCsv } from "~/utils/csv";

definePageMeta({
  layout: "admin",
  name: "AdminReportsOrderLog",
  middleware: "admin",
});

const api = useApi();
const route = useRoute();
const router = useRouter();
const defaults = defaultReportRange();
const queryValue = (key: string, fallback: string) =>
  typeof route.query[key] === "string" ? route.query[key] : fallback;
const applied = computed(() => ({
  from: queryValue("from", defaults.from),
  to: queryValue("to", defaults.to),
  trackingNumber: queryValue("trackingNumber", ""),
  admin: queryValue("admin", ""),
  page: String(
    Number.isSafeInteger(Number(queryValue("page", "1"))) &&
      Number(queryValue("page", "1")) > 0
      ? Number(queryValue("page", "1"))
      : 1,
  ),
  pageSize: "25",
}));
const filters = reactive({
  from: applied.value.from,
  to: applied.value.to,
  trackingNumber: applied.value.trackingNumber,
  admin: applied.value.admin,
});
const page = ref(Number(applied.value.page));
const formError = ref("");
const exportError = ref("");
const exporting = ref(false);

watch(applied, (value) => {
  Object.assign(filters, {
    from: value.from,
    to: value.to,
    trackingNumber: value.trackingNumber,
    admin: value.admin,
  });
  page.value = Number(value.page);
});
watch(page, (value) => {
  if (value !== Number(applied.value.page))
    router.replace({ query: { ...applied.value, page: String(value) } });
});

const { data, status, error, refresh } = await useAsyncData(
  "admin-order-log",
  () =>
    api<ApiOrderLogReport>("/admin/reports/order-log", {
      query: applied.value,
    }),
  { watch: [applied] },
);

async function applyFilters() {
  formError.value = "";
  if (!filters.from || !filters.to || filters.from > filters.to) {
    formError.value = "Elegí un rango de fechas válido.";
    return;
  }
  const next = {
    from: filters.from,
    to: filters.to,
    trackingNumber: filters.trackingNumber.trim(),
    admin: filters.admin.trim(),
  };
  page.value = 1;
  if (
    next.from === applied.value.from &&
    next.to === applied.value.to &&
    next.trackingNumber === applied.value.trackingNumber &&
    next.admin === applied.value.admin
  ) {
    await refresh();
  } else {
    router.replace({ query: next });
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Costa_Rica",
  }).format(new Date(value));
}

function changeLabel(item: ApiOrderLogEntry) {
  if (item.kind === "product") {
    if (item.change === "added") return "Producto agregado";
    if (item.change === "removed") return "Producto retirado";
    return "Cantidad modificada";
  }
  if (item.kind === "credit")
    return item.change === "credit" ? "Crédito a favor" : "Deuda del cliente";
  return item.kind === "status" ? "Estado del pedido" : "Fecha de entrega";
}

function detail(item: ApiOrderLogEntry) {
  if (item.kind === "product")
    return `${item.product.name} (${item.product.code})`;
  if (item.kind === "status") return item.after;
  if (item.kind === "deliveryDate")
    return item.after ? formatReportDate(item.after) : "Sin fecha";
  return "Saldo de crédito del cliente";
}

function value(value: number | string | null, kind: ApiOrderLogEntry["kind"]) {
  if (value === null) return "Sin fecha";
  if (typeof value === "number")
    return kind === "product" ? String(value) : formatPrice(toColones(value));
  if (kind === "deliveryDate") return formatReportDate(value);
  return value;
}

function itemKey(item: ApiOrderLogEntry) {
  const productCode = item.kind === "product" ? item.product.code : "";
  return `${item.modificationId}-${item.kind}-${productCode}`;
}

function csvRow(item: ApiOrderLogEntry) {
  return [
    formatDate(item.date),
    item.trackingNumber,
    item.admin.username,
    item.admin.email,
    changeLabel(item),
    detail(item),
    value(item.before, item.kind),
    value(item.after, item.kind),
  ];
}

async function exportAll() {
  exportError.value = "";
  exporting.value = true;
  try {
    const pageSize = 100;
    const query = {
      from: applied.value.from,
      to: applied.value.to,
      trackingNumber: applied.value.trackingNumber,
      admin: applied.value.admin,
      page: "1",
      pageSize: String(pageSize),
    };
    const first = await api<ApiOrderLogReport>("/admin/reports/order-log", {
      query,
    });
    const items = [...first.items];
    for (let currentPage = 2; currentPage <= first.totalPages; currentPage++) {
      const next = await api<ApiOrderLogReport>("/admin/reports/order-log", {
        query: { ...query, page: String(currentPage) },
      });
      items.push(...next.items);
    }
    downloadCsv(
      "bitacora-pedidos.csv",
      [
        "Fecha",
        "Número de pedido",
        "Usuario administrador",
        "Correo administrador",
        "Tipo de cambio",
        "Detalle",
        "Antes",
        "Después",
      ],
      items.map(csvRow),
    );
  } catch (error) {
    exportError.value = reportErrorMessage(error);
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <section class="report-view">
    <header class="report-view__header">
      <h2>Bitácora de pedidos</h2>
      <p>Consultá los cambios guardados por los administradores.</p>
    </header>
    <AdminReportsTabs />
    <form
      class="report-view__filters order-log-filters"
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
        v-model="filters.trackingNumber"
        label="Número de pedido"
        placeholder="Prefijo del número"
      />
      <AdminFormTextField
        v-model="filters.admin"
        label="Administrador"
        placeholder="Nombre de usuario"
      />
      <AdminButton type="submit" :disabled="status === 'pending'"
        >Filtrar</AdminButton
      >
      <p v-if="formError" class="report-view__error form-error" role="alert">
        {{ formError }}
      </p>
    </form>

    <AdminNotice v-if="status === 'pending'"
      >Consultando la bitácora…</AdminNotice
    >
    <p v-else-if="error" class="report-view__error" role="alert">
      {{ reportErrorMessage(error) }}
    </p>
    <template v-else-if="data">
      <div class="report-view__panel-header">
        <p class="report-view__intro">
          {{ data.total }} {{ data.total === 1 ? "cambio" : "cambios" }}
        </p>
        <AdminButton variant="light" :disabled="exporting" @click="exportAll">
          {{ exporting ? "Preparando CSV…" : "Descargar CSV" }}
        </AdminButton>
      </div>
      <p v-if="exportError" class="report-view__error" role="alert">
        {{ exportError }}
      </p>
      <p v-if="!data.items.length" class="report-view__empty">
        No hay cambios para los filtros seleccionados.
      </p>
      <div
        v-else
        class="report-view__table-scroll"
        role="region"
        aria-label="Cambios en pedidos"
        tabindex="0"
      >
        <table class="report-view__table">
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Pedido</th>
              <th scope="col">Administrador</th>
              <th scope="col">Cambio</th>
              <th scope="col">Detalle</th>
              <th scope="col" class="report-view__numeric">Antes</th>
              <th scope="col" class="report-view__numeric">Después</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in data.items" :key="itemKey(item)">
              <td>{{ formatDate(item.date) }}</td>
              <th scope="row">{{ item.trackingNumber }}</th>
              <td>
                <strong>{{ item.admin.username }}</strong>
                <small>{{ item.admin.email }}</small>
              </td>
              <td>{{ changeLabel(item) }}</td>
              <td>{{ detail(item) }}</td>
              <td class="report-view__numeric">
                {{ value(item.before, item.kind) }}
              </td>
              <td class="report-view__numeric report-view__total">
                {{ value(item.after, item.kind) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination
        v-model="page"
        :total-pages="Math.max(data.totalPages, 1)"
      />
    </template>
  </section>
</template>

<style src="~/assets/css/admin-report-view.css"></style>

<style scoped>
.order-log-filters {
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
}
.form-error {
  grid-column: 1 / -1;
}
@media (max-width: 768px) {
  .order-log-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 400px) {
  .order-log-filters {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
