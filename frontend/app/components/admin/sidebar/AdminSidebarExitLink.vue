<script setup lang="ts">
defineProps<{
  href: string;
  label: string;
}>();
</script>

<template>
  <NuxtLink class="sidebar__exit-link" :to="href">
    <i class="sidebar__icon fa-solid fa-arrow-up-right-from-square" />
    <span class="sidebar__label">{{ label }}</span>
  </NuxtLink>
</template>

<style scoped>
.sidebar__exit-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 8px;
  text-decoration: none;
  border-radius: var(--radius-md);
  width: 100%;
  color: var(--jogo-white);
  transition: background-color 0.2s ease;
  font-weight: var(--font-weight-medium);
  font-size: 13px;
}

.sidebar__exit-link:hover {
  background-color: rgb(255 255 255 / 0.1);
}

.sidebar__icon {
  width: 18px;
  text-align: center;
}
</style>
