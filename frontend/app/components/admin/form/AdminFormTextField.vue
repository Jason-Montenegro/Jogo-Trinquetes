<script lang="ts" setup>
defineProps<{
  label: string;
  error?: string;
  placeholder?: string;
  inputmode?: "text" | "decimal" | "numeric";
  type?: "text" | "date";
  min?: string;
  max?: string;
}>();

const model = defineModel<string>({ default: "" });
const id = useId();
const errorId = `${id}-error`;
</script>

<template>
  <div class="form-field">
    <label class="form-field__label" :for="id">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      :aria-invalid="!!error"
      :aria-describedby="error ? errorId : undefined"
      class="form-field__input"
      :type="type ?? 'text'"
      :min="min"
      :max="max"
      :inputmode="inputmode"
      :placeholder="placeholder"
    />
    <p v-if="error" :id="errorId" class="form-field__error">{{ error }}</p>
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

.form-field__input {
  width: 100%;
  padding: 14px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: 15px;
  line-height: 1.4;
  color: var(--jogo-text);
}

.form-field__input::placeholder {
  color: var(--jogo-muted);
  opacity: 1;
}

.form-field__input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.form-field__input[aria-invalid="true"] {
  border-color: var(--color-danger);
}

.form-field__error {
  font-size: 13px;
  line-height: 1.4;
  color: var(--color-danger);
}
</style>
