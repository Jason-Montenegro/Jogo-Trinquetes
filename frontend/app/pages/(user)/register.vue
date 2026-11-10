<script setup lang="ts">
definePageMeta({
  name: "Crear cuenta",
  middleware: "guest",
});

useHead({
  title: "Crear cuenta · Jogo Trinquetes",
});

const formData = ref<RegisterForm>({
  username: "",
  password: "",
  email: "",
  fullName: "",
  legalId: "",
  phoneNumber: "",
  passwordConfirm: "",
});

const fields: {
  id: string;
  name: keyof RegisterForm;
  label: string;
  type: string;
  autocomplete: string;
  placeholder: string;
  required: boolean;
}[] = [
  {
    id: "register-username",
    name: "username",
    label: "* Nombre de usuario",
    type: "text",
    autocomplete: "username",
    placeholder: "Elige un usuario",
    required: true,
  },
  {
    id: "register-email",
    name: "email",
    label: "* Correo electrónico",
    type: "email",
    autocomplete: "email",
    placeholder: "nombre@correo.com",
    required: true,
  },
  {
    id: "register-full-name",
    name: "fullName",
    label: "* Nombre completo",
    type: "text",
    autocomplete: "name",
    placeholder: "Tu nombre completo",
    required: true,
  },
  {
    id: "register-identification",
    name: "legalId",
    label: "* Identificación",
    type: "text",
    autocomplete: "off",
    placeholder: "Tu identificación",
    required: true,
  },
  {
    id: "register-phone",
    name: "phoneNumber",
    label: "* Teléfono",
    type: "tel",
    autocomplete: "tel",
    placeholder: "Tu teléfono",
    required: true,
  },
  {
    id: "register-password",
    name: "password",
    label: "* Contraseña",
    type: "password",
    autocomplete: "new-password",
    placeholder: "",
    required: true,
  },
  {
    id: "register-password-confirm",
    name: "passwordConfirm",
    label: "* Confirmar contraseña",
    type: "password",
    autocomplete: "new-password",
    placeholder: "",
    required: true,
  },
];

// shown above the submit button
const errorMessage = ref<string | null>(null);
// shown below each field
const fieldErrors = ref<FieldErrors<RegisterForm>>({});

const { setCurrentUser } = useCurrentUser();
const auth = useAuthActions();
const router = useRouter();

// the error of a field goes away as soon as the user edits it
const clearFieldError = (name: keyof RegisterForm) => {
  fieldErrors.value[name] = undefined;
  if (name === "password") fieldErrors.value.passwordConfirm = undefined;
};

const handleSubmit = async () => {
  errorMessage.value = null;
  fieldErrors.value = validateRegisterForm(formData.value);
  if (Object.keys(fieldErrors.value).length > 0) {
    errorMessage.value = "Revisa los campos marcados.";
    return;
  }

  try {
    const { user } = await auth.signup(
      formData.value.username,
      formData.value.password,
      formData.value.email,
      formData.value.legalId,
      formData.value.phoneNumber,
      formData.value.fullName,
    );
    setCurrentUser(user);
    router.push("/");
  } catch (error) {
    const { message, fields } = authErrorFrom(error);
    errorMessage.value = message;
    fieldErrors.value = fieldErrorsFrom(fields);
  }
};
</script>

<template>
  <div class="auth-page">
    <h1 class="auth-page__title">Crear cuenta</h1>

    <section class="auth-card" aria-label="Formulario de registro">
      <form class="auth-form" novalidate @submit.prevent="handleSubmit">
        <div v-for="field in fields" :key="field.id" class="auth-form__field">
          <label :for="field.id" class="auth-form__label">
            {{ field.label }}
          </label>
          <input
            :id="field.id"
            v-model="formData[field.name]"
            class="auth-form__input"
            :type="field.type"
            :name="field.name"
            :autocomplete="field.autocomplete"
            :placeholder="field.placeholder"
            :required="field.required"
            :aria-invalid="Boolean(fieldErrors[field.name])"
            :aria-describedby="
              fieldErrors[field.name] ? `${field.id}-error` : undefined
            "
            @input="clearFieldError(field.name)"
          />
          <p
            v-if="fieldErrors[field.name]"
            :id="`${field.id}-error`"
            class="auth-form__field-error"
          >
            {{ fieldErrors[field.name] }}
          </p>
        </div>

        <p v-if="errorMessage" class="auth-form__error" role="alert">
          {{ errorMessage }}
        </p>

        <button type="submit" class="auth-form__submit">Crear cuenta</button>

        <NuxtLink to="/login" class="auth-form__link">
          ¿Ya tienes cuenta? Iniciar sesión
        </NuxtLink>
      </form>
    </section>
  </div>
</template>

<style scoped>
.auth-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: 1440px;
  margin: 0 auto;
  padding: var(--space-10) 80px var(--space-10);
  color: var(--jogo-text);
}

.auth-page__title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.auth-card {
  width: 100%;
  max-width: 640px;
  padding: var(--space-5);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
  background-color: var(--jogo-white);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.auth-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.auth-form__label {
  color: var(--jogo-muted);
  font-size: var(--font-size-sm);
}

.auth-form__input {
  width: 100%;
  height: 50px;
  padding: 0 var(--space-4);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  background-color: var(--jogo-white);
  color: var(--jogo-text);
  font: inherit;
  font-size: var(--font-size-md);
}

.auth-form__input::placeholder {
  color: var(--jogo-text);
}

.auth-form__input[aria-invalid="true"] {
  border-color: var(--color-danger);
}

.auth-form__field-error {
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.auth-form__input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.auth-form__error {
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--jogo-lavender);
  color: var(--jogo-purple);
  font-size: var(--font-size-sm);
}

.auth-form__submit {
  height: 46px;
  border: none;
  border-radius: 6px;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font: inherit;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.auth-form__submit:hover {
  opacity: 0.9;
}

.auth-form__submit:focus-visible,
.auth-form__link:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.auth-form__link {
  align-self: flex-start;
  color: var(--jogo-purple);
  font-size: var(--font-size-sm);
  text-decoration: none;
}

.auth-form__link:hover {
  text-decoration: underline;
}

@media (max-width: 768px) {
  .auth-page {
    padding: var(--space-6) 28px var(--space-4);
  }

  .auth-card {
    max-width: none;
  }
}
</style>
