<script setup lang="ts">
definePageMeta({
  name: "Iniciar sesión",
});

useHead({
  title: "Iniciar sesión · Jogo Trinquetes",
});

// Shown in the error box above the submit button when the login fails.
const errorMessage = ref<string | null>(null);

const formData = ref({
  username: "",
  password: "",
});

const { currentUser, setCurrentUser } = inject(PROVIDE_CURRENT_USER_KEY)!;
const auth = useAuthActions();
const router = useRouter();

const handleSubmit = async () => {
  // check that the fields from the form are filled
  errorMessage.value = null;
  const username = formData.value.username;
  const password = formData.value.password;
  console.log(`${username} and ${password}`);

  try {
    const { user } = await auth.login(username, password);
    setCurrentUser(user);
    router.push("/");
  } catch (error) {
    const data = (error as { data?: ApiAuthError }).data;
    errorMessage.value =
      data?.error.message ?? "El usuario o la contraseña son incorrectos.";
  }
};
</script>

<template>
  <div class="auth-page">
    <h1 class="auth-page__title">Iniciar sesión</h1>

    <section class="auth-card" aria-labelledby="login-card-title">
      <form class="auth-form" novalidate @submit.prevent="handleSubmit">
        <h2 id="login-card-title" class="auth-form__title">
          Continúa con tu cuenta
        </h2>

        <div class="auth-form__field">
          <label for="login-username" class="auth-form__label">
            Usuario o correo electrónico
          </label>
          <input
            id="login-username"
            class="auth-form__input"
            type="text"
            name="username"
            autocomplete="username"
            placeholder="Tu usuario o correo"
            v-model="formData.username"
            required
          />
        </div>

        <div class="auth-form__field">
          <label for="login-password" class="auth-form__label">
            Contraseña
          </label>
          <input
            id="login-password"
            class="auth-form__input"
            type="password"
            name="password"
            autocomplete="current-password"
            placeholder=""
            v-model="formData.password"
            required
          />
        </div>

        <p v-if="errorMessage" class="auth-form__error" role="alert">
          {{ errorMessage }}
        </p>

        <button type="submit" class="auth-form__submit">Iniciar sesión</button>

        <NuxtLink to="/register" class="auth-form__link">
          ¿No tienes cuenta? Crear cuenta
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
  max-width: 520px;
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

.auth-form__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-tight);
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
