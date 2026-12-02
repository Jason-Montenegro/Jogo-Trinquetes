<script lang="ts" setup>
// Report tabs on desktop, a "Reporte" selector on phones.
const route = useRoute();
const router = useRouter();
const id = useId();

const current = computed(
  () => adminReports.find((report) => route.path.startsWith(report.to))?.to,
);

function onSelect(event: Event) {
  router.push((event.target as HTMLSelectElement).value);
}
</script>

<template>
  <nav class="report-tabs" aria-label="Reportes">
    <NuxtLink
      v-for="report in adminReports"
      :key="report.to"
      :to="report.to"
      class="report-tabs__tab"
    >
      {{ report.label }}
    </NuxtLink>
  </nav>
  <div class="report-select">
    <label class="report-select__label" :for="id">Reporte</label>
    <!-- selected goes on the option: a <select> value is not part of the server
         render, so after a full page load the browser would show the first report -->
    <select :id="id" class="report-select__input" @change="onSelect">
      <option
        v-for="report in adminReports"
        :key="report.to"
        :value="report.to"
        :selected="report.to === current"
      >
        {{ report.label }}
      </option>
    </select>
  </div>
</template>

<style scoped>
.report-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.report-tabs__tab {
  padding: 10px 16px;
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-text);
  text-decoration: none;
}

.report-tabs__tab:hover {
  background-color: var(--jogo-surface);
}

.report-tabs__tab.router-link-active {
  background-color: var(--jogo-lavender);
  border-color: var(--jogo-lavender);
  color: var(--jogo-purple);
  font-weight: var(--font-weight-semibold);
}

.report-tabs__tab:focus-visible,
.report-select__input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.report-select {
  display: none;
}

@media (max-width: 768px) {
  .report-tabs {
    display: none;
  }

  .report-select {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .report-select__label {
    font-size: 14px;
    font-weight: var(--font-weight-medium);
    color: var(--jogo-muted);
  }

  .report-select__input {
    width: 100%;
    padding: 14px;
    background-color: var(--jogo-white);
    border: 1px solid var(--jogo-border);
    border-radius: var(--radius-md);
    font: inherit;
    font-size: 15px;
    color: var(--jogo-text);
  }
}
</style>
