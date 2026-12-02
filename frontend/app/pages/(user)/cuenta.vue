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

// editing the email and phone; the rest of the data cannot be changed here
const { currentUser, setCurrentUser } = useCurrentUser();
const editing = ref(false);
const saving = ref(false);
const saved = ref(false);
const form = reactive<AccountForm>({
  email: "",
  phoneNumber: "",
  currentPassword: "",
});
const fieldErrors = ref<FieldErrors<AccountForm>>({});
const formError = ref<string | null>(null);
const emailInput = ref<HTMLInputElement | null>(null);

const emailChanged = computed(
  () =>
    !!account.value &&
    form.email.trim().toLowerCase() !== account.value.email.toLowerCase(),
);

async function startEditing() {
  if (!account.value) return;
  Object.assign(form, {
    email: account.value.email,
    phoneNumber: account.value.phoneNumber,
    currentPassword: "",
  });
  fieldErrors.value = {};
  formError.value = null;
  saved.value = false;
  editing.value = true;
  await nextTick();
  emailInput.value?.focus();
}

function cancelEditing() {
  editing.value = false;
}

function clearFieldError(name: keyof AccountForm) {
  fieldErrors.value[name] = undefined;
}

async function saveContact() {
  formError.value = null;
  fieldErrors.value = validateAccountForm(form, emailChanged.value);
  if (Object.keys(fieldErrors.value).length > 0) {
    formError.value = "Revisa los campos marcados.";
    return;
  }
  saving.value = true;
  try {
    const { account: updated } = await auth.updateAccount({
      email: form.email.trim(),
      phoneNumber: normalizePhoneNumber(form.phoneNumber),
      ...(emailChanged.value ? { currentPassword: form.currentPassword } : {}),
    });
    data.value = { account: updated };
    // the header and the session keep the email too
    if (currentUser.value)
      setCurrentUser({ ...currentUser.value, email: updated.email });
    editing.value = false;
    saved.value = true;
  } catch (error) {
    const { message, fields } = accountErrorFrom(error);
    formError.value = message;
    fieldErrors.value = fields;
  } finally {
    saving.value = false;
  }
}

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
    <p class="account__description">
      Consulta los datos de tu cuenta y actualiza tu teléfono y correo.
    </p>

    <p v-if="error || !account" class="account__error" role="alert">
      No pudimos cargar los datos de tu cuenta. Intenta de nuevo más tarde.
    </p>

    <template v-else>
      <div class="account__heading">
        <p class="account__username">@{{ account.username }}</p>
        <span class="account__category">{{ categoryLabel }}</span>
      </div>

      <p v-if="saved" class="account__success" role="status">
        Tus datos de contacto se actualizaron.
      </p>

      <div class="account__panels">
        <section
          class="panel panel--personal"
          aria-labelledby="account-personal-title"
        >
          <div class="panel__header">
            <h2 id="account-personal-title" class="panel__title">
              Datos personales
            </h2>
            <button
              v-if="!editing"
              type="button"
              class="panel__edit"
              @click="startEditing"
            >
              Editar teléfono y correo
            </button>
          </div>
          <div class="field field--name">
            <p class="field__label">Nombre completo</p>
            <p class="field__name">{{ account.fullName }}</p>
            <p v-if="!editing" class="field__email">{{ account.email }}</p>
          </div>
          <hr class="panel__separator" />
          <div class="field">
            <p class="field__label">Identificación</p>
            <p class="field__value">{{ legalId }}</p>
          </div>
          <div v-if="!editing" class="field">
            <p class="field__label">Teléfono</p>
            <p class="field__value">{{ phoneNumber }}</p>
          </div>

          <form
            v-else
            class="contact-form"
            novalidate
            aria-label="Editar teléfono y correo"
            @submit.prevent="saveContact"
          >
            <div class="contact-form__field">
              <label for="account-email" class="field__label"
                >Correo electrónico</label
              >
              <input
                id="account-email"
                ref="emailInput"
                v-model="form.email"
                class="contact-form__input"
                type="email"
                autocomplete="email"
                :aria-invalid="Boolean(fieldErrors.email)"
                :aria-describedby="
                  fieldErrors.email ? 'account-email-error' : undefined
                "
                @input="clearFieldError('email')"
              />
              <p
                v-if="fieldErrors.email"
                id="account-email-error"
                class="contact-form__field-error"
              >
                {{ fieldErrors.email }}
              </p>
            </div>
            <div class="contact-form__field">
              <label for="account-phone" class="field__label">Teléfono</label>
              <input
                id="account-phone"
                v-model="form.phoneNumber"
                class="contact-form__input"
                type="tel"
                inputmode="numeric"
                autocomplete="tel"
                placeholder="8888-8888"
                :aria-invalid="Boolean(fieldErrors.phoneNumber)"
                :aria-describedby="
                  fieldErrors.phoneNumber ? 'account-phone-error' : undefined
                "
                @input="clearFieldError('phoneNumber')"
              />
              <p
                v-if="fieldErrors.phoneNumber"
                id="account-phone-error"
                class="contact-form__field-error"
              >
                {{ fieldErrors.phoneNumber }}
              </p>
            </div>
            <div v-if="emailChanged" class="contact-form__field">
              <label for="account-password" class="field__label"
                >Contraseña actual</label
              >
              <input
                id="account-password"
                v-model="form.currentPassword"
                class="contact-form__input"
                type="password"
                autocomplete="current-password"
                :aria-invalid="Boolean(fieldErrors.currentPassword)"
                aria-describedby="account-password-hint"
                @input="clearFieldError('currentPassword')"
              />
              <p
                v-if="fieldErrors.currentPassword"
                class="contact-form__field-error"
              >
                {{ fieldErrors.currentPassword }}
              </p>
              <p id="account-password-hint" class="contact-form__hint">
                Por seguridad, cambiar el correo requiere tu contraseña. También
                lo usarás para iniciar sesión.
              </p>
            </div>

            <p v-if="formError" class="account__error" role="alert">
              {{ formError }}
            </p>

            <div class="contact-form__actions">
              <button type="submit" class="actions__primary" :disabled="saving">
                {{ saving ? "Guardando…" : "Guardar cambios" }}
              </button>
              <button
                type="button"
                class="actions__secondary"
                :disabled="saving"
                @click="cancelEditing"
              >
                Cancelar
              </button>
            </div>
          </form>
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

.account__success {
  padding: var(--space-3);
  background-color: var(--color-success-subtle);
  border-radius: var(--radius-md);
  font-size: 14px;
  color: var(--color-success);
}

.panel__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.panel__edit {
  padding: 8px 14px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: 14px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
  cursor: pointer;
}

.panel__edit:hover {
  background-color: var(--jogo-surface);
}

.contact-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.contact-form__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.contact-form__input {
  width: 100%;
  height: 48px;
  padding: 0 var(--space-4);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: var(--font-size-md);
  color: var(--jogo-text);
}

.contact-form__input[aria-invalid="true"] {
  border-color: var(--color-danger);
}

.contact-form__field-error {
  font-size: var(--font-size-sm);
  color: var(--color-danger);
}

.contact-form__hint {
  font-size: var(--font-size-xs);
  color: var(--jogo-muted);
}

.contact-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.contact-form__actions button {
  font: inherit;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.contact-form__actions button:disabled {
  opacity: 0.6;
  cursor: progress;
}

.panel__edit:focus-visible,
.contact-form__input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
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

  .actions,
  .contact-form__actions {
    flex-direction: column;
  }

  .actions__primary,
  .actions__secondary,
  .contact-form__actions button {
    width: 100%;
  }
}
</style>
