<script lang="ts" setup>
defineProps<{
  href: string;
  iconClass: string;
  label: string;
}>();
</script>

<template>
  <NuxtLink class="sidebar__link" :to="href">
    <i class="sidebar__icon" :class="iconClass"></i>
    <span class="sidebar__label">{{ label }}</span>
  </NuxtLink>
</template>

<style scoped>
.sidebar__link {
  display: block;
  padding: var(--space-2) var(--space-4);
  margin-bottom: var(--space-2);
  text-decoration: none;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  width: 100%;
  color: var(--admin-color-sidebar-text);
  background-color: var(--admin-color-sidebar-bg);
  border-bottom: 1px solid var(--admin-color-sidebar-text);
  transition: background-color 0.3s ease;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-md);
}

.sidebar__link:hover {
  color: var(--admin-color-sidebar-bg);
  background-color: var(--admin-color-sidebar-text-hover);
}

.sidebar__link:active {
  color: var(--admin-color-sidebar-bg);
  background-color: var(--admin-color-sidebar-text-active);
}

.sidebar__icon {
  max-width: var(--space-5);
  width: 100%;
  height: auto;
}
</style>