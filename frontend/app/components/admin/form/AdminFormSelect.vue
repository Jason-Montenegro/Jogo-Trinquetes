<script lang="ts" setup>
defineProps<{
  label: string;
  error?: string;
  placeholder: string;
  options: readonly string[];
}>();

const model = defineModel<string>({ default: "" });
const id = useId();
const errorId = `${id}-error`;
</script>

<template>
  <div class="form-field">
    <label class="form-field__label" :for="id">{{ label }}</label>
    <div class="form-field__select">
      <select
        :id="id"
        v-model="model"
        class="form-field__input"
        :aria-invalid="!!error"
        :aria-describedby="error ? errorId : undefined"
      >
        <option value="" disabled>{{ placeholder }}</option>
        <option v-for="option in options" :key="option" :value="option">
          {{ option }}
        </option>
      </select>
      <span class="form-field__chevron" aria-hidden="true">⌄</span>
    </div>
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

.form-field__select {
  position: relative;
}

.form-field__input {
  width: 100%;
  padding: 12px 40px 12px 12px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  font: inherit;
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-text);
  appearance: none;
  cursor: pointer;
}

.form-field__input:invalid {
  color: var(--jogo-muted);
}

.form-field__input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.form-field__chevron {
  position: absolute;
  top: 50%;
  right: 12px;
  width: 20px;
  font-size: var(--font-size-md);
  color: var(--jogo-purple);
  text-align: center;
  transform: translateY(-50%);
  pointer-events: none;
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
