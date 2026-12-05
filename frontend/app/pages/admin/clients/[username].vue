<script lang="ts" setup>
import { fromApiAdminOrder } from "~/utils/apiAdminOrders";
import {
  clientCategoryLabel,
  type ApiAdminClientDetail,
} from "~/utils/apiAdminClients";

definePageMeta({
  layout: "admin",
  name: "AdminClientDetail",
  middleware: "admin",
});

const route = useRoute();
const api = useApi();
const username = computed(() => String(route.params.username));
const { data, error } = await useAsyncData(
  () => `admin-client-${username.value}`,
  () =>
    api<ApiAdminClientDetail>(
      `/admin/clients/${encodeURIComponent(username.value)}`,
    ),
);
const client = computed(() => data.value?.client);
const orders = computed(() =>
  (data.value?.orders ?? []).map(fromApiAdminOrder),
);
</script>

<template>
  <div class="admin-client">
    <NuxtLink :to="{ name: 'AdminClients' }" class="admin-client__back">
      ← Volver a clientes
    </NuxtLink>

    <template v-if="client">
      <header class="admin-client__header">
        <h2 class="admin-client__title">{{ client.name }}</h2>
        <span
          class="admin-client__category"
          :class="`admin-client__category--${client.category}`"
        >
          {{ clientCategoryLabel(client.category) }}
        </span>
      </header>

      <dl class="admin-client__data">
        <div>
          <dt>Usuario</dt>
          <dd>{{ client.username }}</dd>
        </div>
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

      <section class="admin-client__orders" aria-labelledby="client-orders">
        <h3 id="client-orders" class="admin-client__subtitle">Pedidos</h3>
        <p v-if="!orders.length" class="admin-client__muted">
          Este cliente todavía no tiene pedidos.
        </p>
        <ul v-else class="admin-client__list">
          <li v-for="order in orders" :key="order.trackingNumber">
            <AdminOrdersCard :order="order" :client="client.username" />
          </li>
        </ul>
      </section>
    </template>

    <p v-else-if="error?.statusCode === 404" class="admin-client__muted">
      No encontramos este cliente.
    </p>
    <p v-else class="admin-client__error" role="alert">
      No pudimos cargar el cliente. Intenta de nuevo más tarde.
    </p>
  </div>
</template>

<style scoped>
.admin-client {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: 40px;
}

.admin-client__back {
  align-self: flex-start;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  color: var(--jogo-purple);
  text-decoration: none;
}

.admin-client__back:hover {
  text-decoration: underline;
}

.admin-client__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.admin-client__title {
  font-size: 34px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.admin-client__category {
  padding: 2px 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: var(--font-weight-medium);
  background-color: var(--jogo-surface);
  color: var(--jogo-muted);
}

.admin-client__category--frecuente {
  background-color: var(--jogo-lavender);
  color: var(--jogo-purple);
}

.admin-client__data {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-4);
  padding: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.admin-client__data dt {
  font-size: 12px;
  text-transform: uppercase;
  color: var(--jogo-muted);
}

.admin-client__data dd {
  font-size: 15px;
  color: var(--jogo-text);
  overflow-wrap: anywhere;
}

.admin-client__orders {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.admin-client__subtitle {
  font-size: 20px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.admin-client__muted {
  font-size: 15px;
  color: var(--jogo-muted);
}

.admin-client__error {
  padding: var(--space-3);
  background-color: var(--color-danger-subtle);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--color-danger);
}

.admin-client__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

@media (max-width: 768px) {
  .admin-client {
    padding: 18px;
  }

  .admin-client__title {
    font-size: 27px;
  }
}
</style>
