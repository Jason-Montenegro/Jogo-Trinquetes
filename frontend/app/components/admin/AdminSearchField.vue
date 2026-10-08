<script lang="ts" setup>
defineProps<{
  placeholder: string;
  label: string;
}>();

const model = defineModel<string>({ default: "" });
</script>

<template>
  <div class="admin-search">
    <input
      v-model="model"
      class="admin-search__input"
      type="search"
      :placeholder="placeholder"
      :aria-label="label"
    />
    <img
      class="admin-search__icon"
      src="/images/admin/icons/search.svg"
      alt=""
      width="20"
      height="20"
    />
  </div>
</template>

<style scoped>
.admin-search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 12px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
}

.admin-search__input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: none;
  font: inherit;
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-text);
}

.admin-search__input::placeholder {
  color: var(--jogo-text);
  opacity: 1;
}

.admin-search:focus-within {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.admin-search__icon {
  flex-shrink: 0;
}
</style>
