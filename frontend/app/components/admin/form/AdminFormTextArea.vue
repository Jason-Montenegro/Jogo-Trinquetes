<script lang="ts" setup>
defineProps<{
  label: string;
  placeholder?: string;
}>();

const model = defineModel<string>({ default: "" });
const id = useId();
</script>

<template>
  <div class="form-field">
    <label class="form-field__label" :for="id">{{ label }}</label>
    <textarea
      :id="id"
      v-model="model"
      class="form-field__input"
      :placeholder="placeholder"
    />
  </div>
</template>

<style scoped>
.form-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.form-field__label {
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-muted);
}

.form-field__input {
  width: 100%;
  height: 132px;
  padding: 14px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-text);
  resize: vertical;
}

.form-field__input::placeholder {
  color: var(--jogo-muted);
  opacity: 1;
}

.form-field__input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}
</style>
