<script lang="ts" setup>
defineProps<{
  label: string;
}>();

const model = defineModel<boolean>({ default: false });
</script>

<template>
  <label class="form-checkbox">
    <input v-model="model" type="checkbox" class="form-checkbox__input" />
    <span class="form-checkbox__label">{{ label }}</span>
  </label>
</template>

<style scoped>
.form-checkbox {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  align-self: flex-start;
  cursor: pointer;
}

.form-checkbox__input {
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--jogo-purple);
  cursor: pointer;
}

.form-checkbox__input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.form-checkbox__label {
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-text);
}
</style>
