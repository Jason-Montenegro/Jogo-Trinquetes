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
    <span class="sidebar__arrow" aria-hidden="true">→</span>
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

.sidebar__arrow {
  display: none;
}

@media (max-width: 768px) {
  .sidebar__exit-link {
    padding: var(--space-3);
    font-size: 17px;
    line-height: 1.4;
    color: var(--jogo-purple);
  }

  .sidebar__exit-link:hover {
    background-color: var(--jogo-surface);
  }

  .sidebar__icon {
    display: none;
  }

  .sidebar__arrow {
    display: inline;
    margin-left: -6px;
  }
}
</style>
