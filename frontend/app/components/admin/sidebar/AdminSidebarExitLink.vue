<script setup lang="ts">
defineProps<{
  href: string;
  label: string;
}>();
</script>

<template>
  <NuxtLink class="sidebar__exit-link" :to="href">
    <i class="sidebar__icon fa-solid fa-arrow-up-right-from-square"></i>
    <span class="sidebar__label">{{ label }}</span>
  </NuxtLink>
</template>

<style scoped>
.sidebar__exit-link {
  display: block;
  padding: var(--space-2) var(--space-4);
  /* text-decoration: none; */
  border-radius: var(--radius-sm);
  width: 100%;
  color: var(--admin-color-sidebar-text);
  background-color: var(--admin-color-sidebar-bg);
  transition: background-color 0.3s ease;
  font-weight: var(--font-weight-regular);
}

.sidebar__exit-link:hover {
  color: var(--admin-color-sidebar-bg);
  background-color: var(--admin-color-sidebar-text-hover);
}

.sidebar__exit-link:active {
  color: var(--admin-color-sidebar-bg);
  background-color: var(--admin-color-sidebar-text-active);
}

.sidebar__icon {
  max-width: var(--space-5);
  width: 100%;
  height: auto;
}
</style>