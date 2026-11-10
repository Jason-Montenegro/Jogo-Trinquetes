<script lang="ts" setup>
definePageMeta({
  layout: "admin",
  name: "Admin",
  middleware: "admin",
});
</script>

<template>
  <div class="admin-dashboard">
    <header class="admin-dashboard__header">
      <h2>Inicio</h2>
      <p>Selecciona una sección para administrarla</p>
    </header>
  </div>
</template>

<style scoped>
.admin-dashboard {
  height: 100%;
  width: 100%;
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  background-color: var(--color-surface);
}

.admin-dashboard__header h2 {
  margin: 0 0 var(--space-2);
  font-size: var(--font-size-xl);
  color: var(--color-text);
  font-weight: var(--font-weight-bold);
}

.admin-dashboard__header p {
  margin: 0;
  color: var(--color-text-muted);
}

@media (max-width: 480px) {
  .admin-dashboard {
    padding: var(--space-4);
  }
}
</style>
