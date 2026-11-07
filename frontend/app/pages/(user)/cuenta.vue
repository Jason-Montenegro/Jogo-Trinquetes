<script lang="ts" setup>
import type { ApiOrderSummary } from "~/utils/apiCheckout";
import { formatOrderDate } from "~/utils/apiCheckout";
import { formatCartPrice, toColones } from "~/utils/apiCart";

definePageMeta({
  name: "Mi cuenta",
  middleware: "client",
});

useHead({
  title: "Mi cuenta · Jogo Trinquetes",
});

const auth = useAuthActions();
const { data, error } = await useAsyncData("account", () => auth.getAccount());

const account = computed(() => data.value?.account ?? null);

// order summary: the client's orders and their current status
const api = useApi();
const { data: orders, error: ordersError } = await useAsyncData(
  "account-orders",
  () => api<ApiOrderSummary[]>("/checkout/orders"),
);

const CATEGORY_LABELS: Record<string, string> = {
  regular: "Cliente regular",
  frecuente: "Cliente frecuente",
};

const categoryLabel = computed(() => {
  const category = account.value?.categoryName ?? "";
  return CATEGORY_LABELS[category] ?? `Cliente ${category}`;
});

// 8888-8888
const phoneNumber = computed(() => {
  const phone = account.value?.phoneNumber ?? "";
  if (!phone) return "Sin registrar";
  return phone.length === 8 ? `${phone.slice(0, 4)}-${phone.slice(4)}` : phone;
});

// cédula as 1-2345-6789, DIMEX and passport as stored
const legalId = computed(() => {
  const id = account.value?.legalId ?? "";
  return /^\d{9}$/.test(id)
    ? `${id.slice(0, 1)}-${id.slice(1, 5)}-${id.slice(5)}`
    : id;
});
</script>

<template>
  <div class="account">
    <h1 class="account__title">Mi cuenta</h1>
    <p class="account__description">Consulta los datos de tu cuenta.</p>

    <p v-if="error || !account" class="account__error" role="alert">
      No pudimos cargar los datos de tu cuenta. Intenta de nuevo más tarde.
    </p>

    <template v-else>
      <div class="account__heading">
        <p class="account__username">@{{ account.username }}</p>
        <span class="account__category">{{ categoryLabel }}</span>
      </div>

      <div class="account__panels">
        <section
          class="panel panel--personal"
          aria-labelledby="account-personal-title"
        >
          <h2 id="account-personal-title" class="panel__title">
            Datos personales
          </h2>
          <div class="field field--name">
            <p class="field__label">Nombre completo</p>
            <p class="field__name">{{ account.fullName }}</p>
            <p class="field__email">{{ account.email }}</p>
          </div>
          <hr class="panel__separator" />
          <div class="field">
            <p class="field__label">Identificación</p>
            <p class="field__value">{{ legalId }}</p>
          </div>
          <div class="field">
            <p class="field__label">Teléfono</p>
            <p class="field__value">{{ phoneNumber }}</p>
          </div>
        </section>

        <section
          class="panel panel--access"
          aria-labelledby="account-access-title"
        >
          <h2 id="account-access-title" class="panel__title">
            Acceso a la cuenta
          </h2>
          <div class="field">
            <p class="field__label">Nombre de usuario</p>
            <p class="field__value">{{ account.username }}</p>
          </div>
          <div class="field">
            <p class="field__label">Correo electrónico</p>
            <p class="field__value">{{ account.email }}</p>
          </div>
          <hr class="panel__separator" />
          <div class="field">
            <p class="field__label">Tipo de cliente</p>
            <p class="field__value">{{ categoryLabel }}</p>
          </div>
        </section>
      </div>

      <section class="panel orders" aria-labelledby="account-orders-title">
        <h2 id="account-orders-title" class="panel__title">Mis pedidos</h2>

        <p v-if="ordersError" class="account__error" role="alert">
          No pudimos cargar tus pedidos.
        </p>
        <p v-else-if="!orders?.length" class="orders__empty">
          Aún no tienes pedidos.
        </p>
        <ul v-else class="orders__list">
          <li v-for="order in orders" :key="order.trackingNumber">
            <NuxtLink
              :to="`/compra-confirmada/${encodeURIComponent(order.trackingNumber)}`"
              class="order"
            >
              <div class="order__main">
                <span class="order__number">{{ order.trackingNumber }}</span>
                <span class="order__meta">
                  {{ formatOrderDate(order.orderDate) }} ·
                  {{ order.itemCount }}
                  {{ order.itemCount === 1 ? "unidad" : "unidades" }}
                  <template v-if="order.hasBackorder"
                    >· incluye contrapedido</template
                  >
                </span>
              </div>
              <span class="order__total">
                {{ formatCartPrice(toColones(order.total)) }}
              </span>
              <span class="order__status">{{ order.status }}</span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </template>

    <div class="actions">
      <NuxtLink to="/catalogo" class="actions__primary">Ver catálogo</NuxtLink>
      <NuxtLink to="/logout" class="actions__secondary">Cerrar sesión</NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.account {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: min(100% - 2 * var(--space-5), 1120px);
  margin: 0 auto;
  padding: 36px 0 48px;
  line-height: 1.45;
}

.account__title {
  font-size: 28px;
  font-weight: var(--font-weight-bold);
  color: var(--jogo-ink-purple);
}

.account__description {
  margin-top: calc(-1 * var(--space-3));
  font-size: 14px;
  color: var(--jogo-muted);
}

.account__error {
  padding: var(--space-3);
  background-color: var(--color-danger-subtle);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--color-danger);
}

.account__heading {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.account__username {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-muted);
}

.account__category {
  flex-shrink: 0;
  padding: 6px 12px;
  background-color: var(--jogo-lavender);
  border-radius: 16px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.orders__empty {
  font-size: 14px;
  color: var(--jogo-muted);
}

.orders__list {
  display: flex;
  flex-direction: column;
  list-style: none;
}

.order {
  display: flex;
  gap: var(--space-4);
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid var(--jogo-border);
  color: var(--jogo-text);
  text-decoration: none;
}

.order:hover .order__number {
  text-decoration: underline;
}

.order__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.order__number {
  font-weight: var(--font-weight-semibold);
}

.order__meta {
  font-size: 13px;
  color: var(--jogo-muted);
}

.order__total {
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
  white-space: nowrap;
}

.order__status {
  padding: 6px 12px;
  background-color: var(--jogo-lavender);
  border-radius: 16px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
  white-space: nowrap;
}

.account__panels {
  display: flex;
  align-items: flex-start;
  gap: var(--space-5);
}

/* Paneles */
.panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  padding: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.panel--personal {
  flex: 647 1 0;
}

.panel--access {
  flex: 464 1 0;
}

.panel__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.panel__separator {
  width: 100%;
  height: 1px;
  margin: 0;
  background-color: var(--jogo-border);
  border: none;
}

/* Datos */
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-wrap: anywhere;
}

.field--name {
  gap: var(--space-1);
}

.field__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  text-transform: uppercase;
  color: var(--jogo-muted);
}

.field__value {
  font-size: 14px;
  color: var(--jogo-text);
}

.field__name {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.field__email {
  font-size: 14px;
  color: var(--jogo-muted);
}

/* Acciones */
.actions {
  display: flex;
  gap: var(--space-3);
}

.actions__primary,
.actions__secondary {
  display: block;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  text-align: center;
  text-decoration: none;
}

.actions__primary {
  width: 228px;
  background-color: var(--jogo-purple);
  border: 1px solid var(--jogo-purple);
  color: var(--jogo-white);
}

.actions__primary:hover {
  opacity: 0.9;
}

.actions__secondary {
  min-width: 180px;
  padding-inline: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  color: var(--jogo-purple);
}

.actions__secondary:hover {
  background-color: var(--jogo-surface);
}

.actions__primary:focus-visible,
.actions__secondary:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .account {
    width: min(100% - 36px, 1120px);
    padding: 28px 0 40px;
  }

  .account__title {
    font-size: 26px;
  }

  .account__panels {
    flex-direction: column;
    align-items: stretch;
  }

  .panel {
    padding: 20px;
  }

  .actions {
    flex-direction: column;
  }

  .actions__primary,
  .actions__secondary {
    width: 100%;
  }
}
</style>
