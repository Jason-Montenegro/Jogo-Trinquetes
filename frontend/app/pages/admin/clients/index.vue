<script lang="ts" setup>
import {
  clientCategoryLabel,
  type ApiAdminClient,
} from "~/utils/apiAdminClients";

definePageMeta({
  layout: "admin",
  name: "AdminClients",
  middleware: "admin",
});

const PAGE_SIZE = 12;

const api = useApi();
const router = useRouter();
const { data: clients, error } = await useAsyncData("admin-clients", () =>
  api<ApiAdminClient[]>("/admin/clients"),
);

const search = ref("");
const page = ref(1);
watch(search, () => {
  page.value = 1;
});

// case and accent insensitive, so "jose" finds "José"
const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const filtered = computed(() => {
  const term = normalize(search.value.trim());
  return (clients.value ?? []).filter((client) =>
    [client.username, client.name, client.email, client.phoneNumber].some(
      (field) => normalize(field).includes(term),
    ),
  );
});
const totalPages = computed(() =>
  Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)),
);
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
);

function open(client: ApiAdminClient) {
  router.push(adminClientPath(client.username));
}
</script>

<template>
  <div class="admin-clients">
    <header class="admin-clients__header">
      <div>
        <h2 class="admin-clients__title">Clientes</h2>
        <p class="admin-clients__subtitle">
          Consulta los clientes registrados y sus pedidos.
        </p>
      </div>
      <AdminSearchField
        v-model="search"
        class="admin-clients__search"
        label="Buscar cliente"
        placeholder="Buscar por usuario, nombre, correo o teléfono"
      />
    </header>

    <p v-if="error" class="admin-clients__error" role="alert">
      No pudimos cargar los clientes. Intenta de nuevo más tarde.
    </p>
    <p v-else-if="!clients?.length" class="admin-clients__subtitle">
      Todavía no hay clientes registrados.
    </p>
    <p v-else-if="!filtered.length" class="admin-clients__subtitle">
      No encontramos clientes con esa búsqueda.
    </p>

    <template v-else>
      <div class="report-table-wrapper">
        <table class="report-table">
          <thead>
            <tr>
              <th scope="col">Usuario</th>
              <th scope="col">Nombre</th>
              <th scope="col">Correo</th>
              <th scope="col">Teléfono</th>
              <th scope="col">Categoría</th>
              <th scope="col" class="report-table__number">Pedidos</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="client in visible"
              :key="client.username"
              class="admin-clients__row"
              @click="open(client)"
            >
              <th scope="row">
                <NuxtLink
                  :to="adminClientPath(client.username)"
                  class="admin-clients__link"
                  @click.stop
                >
                  {{ client.username }}
                </NuxtLink>
              </th>
              <td>{{ client.name }}</td>
              <td>{{ client.email }}</td>
              <td>{{ client.phoneNumber || "—" }}</td>
              <td>
                <span
                  class="admin-clients__category"
                  :class="`admin-clients__category--${client.category}`"
                >
                  {{ clientCategoryLabel(client.category) }}
                </span>
              </td>
              <td class="report-table__number">{{ client.orders }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <ul class="report-cards">
        <li v-for="client in visible" :key="client.username">
          <NuxtLink
            :to="adminClientPath(client.username)"
            class="report-card admin-clients__card"
          >
            <div class="report-card__header">
              <div>
                <h3 class="admin-clients__name">{{ client.name }}</h3>
                <p class="admin-clients__muted">{{ client.username }}</p>
              </div>
              <span
                class="admin-clients__category"
                :class="`admin-clients__category--${client.category}`"
              >
                {{ clientCategoryLabel(client.category) }}
              </span>
            </div>
            <dl class="report-card__data">
              <div>
                <dt>Correo</dt>
                <dd>{{ client.email }}</dd>
              </div>
              <div>
                <dt>Teléfono</dt>
                <dd>{{ client.phoneNumber || "—" }}</dd>
              </div>
              <div>
                <dt>Pedidos</dt>
                <dd>{{ client.orders }}</dd>
              </div>
            </dl>
          </NuxtLink>
        </li>
      </ul>

      <AdminPagination v-model="page" :total-pages="totalPages" />
      <p class="admin-clients__subtitle admin-clients__note">
        {{ filtered.length }}
        {{ filtered.length === 1 ? "cliente" : "clientes" }}. La cantidad de
        pedidos incluye los cancelados.
      </p>
    </template>
  </div>
</template>

<style scoped src="~/assets/css/admin-sales-report.css"></style>

<style scoped>
.admin-clients {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: 40px;
}

.admin-clients__header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-4);
}

.admin-clients__title {
  font-size: 34px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.admin-clients__subtitle {
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-muted);
}

.admin-clients__note {
  font-size: 13px;
}

.admin-clients__search {
  width: min(100%, 380px);
}

.admin-clients__error {
  padding: var(--space-3);
  background-color: var(--color-danger-subtle);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--color-danger);
}

.admin-clients__row {
  cursor: pointer;
}

.admin-clients__row:hover > * {
  background-color: var(--jogo-surface);
}

.admin-clients__link {
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
  text-decoration: none;
}

.admin-clients__link:hover {
  text-decoration: underline;
}

.admin-clients__link:focus-visible,
.admin-clients__card:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.admin-clients__category {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: var(--font-weight-medium);
  background-color: var(--jogo-surface);
  color: var(--jogo-muted);
  white-space: nowrap;
}

.admin-clients__category--frecuente {
  background-color: var(--jogo-lavender);
  color: var(--jogo-purple);
}

.admin-clients__card {
  color: inherit;
  text-decoration: none;
}

.admin-clients__name {
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.admin-clients__muted {
  font-size: 13px;
  color: var(--jogo-muted);
}

@media (max-width: 768px) {
  .admin-clients {
    padding: 18px;
  }

  .admin-clients__title {
    font-size: 27px;
  }

  .admin-clients__search {
    width: 100%;
  }
}
</style>
