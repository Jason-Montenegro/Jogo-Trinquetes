<script lang="ts" setup>
defineProps<{
  label: string;
  value: string;
}>();
</script>

<template>
  <div class="form-field">
    <p class="form-field__label">{{ label }}</p>
    <p class="form-field__value">{{ value }}</p>
  </div>
</template>

<style scoped>
.form-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.form-field__label {
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-muted);
}

.form-field__value {
  padding: 14px;
  background-color: var(--jogo-surface);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-purple);
}
</style>
