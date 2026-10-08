<template>
  <main class="error-container">
    <h1 class="error-container__title">
      Ups... parece que el sitio que buscas no existe
    </h1>
    <p class="error-container__message">
      Página no encontrada: {{ useRoute().path || "/" }}
    </p>
    <a class="error-container__link" href="/">Volver al inicio</a>
  </main>
</template>

<style scoped>
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  gap: var(--space-4);
  padding-inline: var(--space-4);
  background-color: var(--color-bg);
}

.error-container__title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  max-width: 28ch;
  text-align: center;
  text-wrap: balance;
}

.error-container__message {
  font-size: var(--font-size-lg);
  color: var(--color-text-subtle);
  max-width: min(100%, 60ch);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.error-container__link {
  font-size: var(--font-size-lg);
  text-decoration: none;
  color: var(--color-text);
  text-decoration: underline;
  transition:
    color 0.3s ease,
    font-size 0.3s ease;

  &:hover {
    color: var(--color-text-subtle);
    font-size: var(--font-size-xl);
  }

  &:active {
    color: var(--color-text);
    font-size: var(--font-size-lg);
  }
}
</style>
