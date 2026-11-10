<script lang="ts" setup>
import type { RouteLocationRaw } from "vue-router";

// A link when `to` is set, a button otherwise. The width comes from the parent.
withDefaults(
  defineProps<{
    to?: RouteLocationRaw;
    variant?: "primary" | "light";
    type?: "button" | "submit";
  }>(),
  { to: undefined, variant: "primary", type: "button" },
);
</script>

<template>
  <NuxtLink
    v-if="to"
    :to="to"
    class="admin-button"
    :class="`admin-button--${variant}`"
  >
    <slot />
  </NuxtLink>
  <button
    v-else
    :type="type"
    class="admin-button"
    :class="`admin-button--${variant}`"
  >
    <slot />
  </button>
</template>

<style scoped>
.admin-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-3);
  border: none;
  border-radius: var(--radius-md);
  font: inherit;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.admin-button--primary {
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
}

.admin-button--light {
  background-color: var(--jogo-white);
  color: var(--jogo-purple);
}

.admin-button:disabled {
  cursor: default;
  opacity: 0.7;
}

.admin-button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
