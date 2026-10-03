<script lang="ts" setup>
defineProps<{
  href: string;
  iconClass: string;
  label: string;
}>();
</script>

<template>
  <NuxtLink class="sidebar__link" :to="href">
    <i class="sidebar__icon" :class="iconClass" />
    <span class="sidebar__label">{{ label }}</span>
  </NuxtLink>
</template>

<style scoped>
.sidebar__link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 8px;
  margin-bottom: var(--space-1);
  text-decoration: none;
  border-radius: var(--radius-md);
  width: 100%;
  color: var(--jogo-white);
  transition: background-color 0.2s ease;
  font-weight: var(--font-weight-medium);
  font-size: 13px;
}

.sidebar__link:hover {
  background-color: rgb(255 255 255 / 0.1);
}

.sidebar__link.router-link-active:not([href="/admin"]),
.sidebar__link.router-link-exact-active {
  background-color: rgb(255 255 255 / 0.16);
}

.sidebar__icon {
  width: 18px;
  text-align: center;
}

@media (max-width: 768px) {
  .sidebar__link {
    padding: var(--space-3);
    margin-bottom: 0;
    font-size: 17px;
    line-height: 1.4;
    color: var(--jogo-purple);
  }

  .sidebar__link:hover {
    background-color: var(--jogo-surface);
  }

  .sidebar__link.router-link-active:not([href="/admin"]),
  .sidebar__link.router-link-exact-active {
    background-color: var(--jogo-lavender);
  }

  .sidebar__icon {
    display: none;
  }
}
</style>
