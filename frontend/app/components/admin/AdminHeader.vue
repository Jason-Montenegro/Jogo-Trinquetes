<script lang="ts" setup>
defineProps<{
  menuOpen: boolean;
}>();

defineEmits<{
  "open-menu": [];
}>();
</script>

<template>
  <header class="admin-top-header">
    <NuxtLink to="/admin" class="admin-top-header__logo">
      <img
        src="/images/general/logo-jogo-trinquetes.png"
        alt="Jogo Trinquetes"
      />
    </NuxtLink>
    <span class="admin-top-header__section">Administración</span>
    <NuxtLink to="/" class="admin-top-header__store-link"
      >Ver tienda →</NuxtLink
    >
    <button
      type="button"
      class="admin-top-header__menu-button"
      aria-label="Abrir menú de administración"
      :aria-expanded="menuOpen"
      @click="$emit('open-menu')"
    >
      ☰
    </button>
  </header>
</template>

<style scoped>
.admin-top-header {
  display: flex;
  align-items: center;
  gap: 40px;
  height: 96px;
  padding: 0 44px;
  background-color: var(--jogo-white);
  border-bottom: 1px solid var(--jogo-border);
  flex-shrink: 0;
}

.admin-top-header__logo img {
  display: block;
  height: 86px;
  width: auto;
}

.admin-top-header__section {
  color: var(--jogo-purple);
  font-size: var(--font-size-md);
}

.admin-top-header__store-link {
  margin-left: auto;
  color: var(--jogo-purple);
  font-size: 15px;
  text-decoration: none;
}

.admin-top-header__store-link:hover {
  text-decoration: underline;
}

.admin-top-header__menu-button {
  display: none;
  margin-left: auto;
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: 25px;
  font-weight: var(--font-weight-medium);
  line-height: normal;
  color: var(--jogo-purple);
  cursor: pointer;
}

.admin-top-header__menu-button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .admin-top-header {
    gap: var(--space-5);
    height: 68px;
    padding: 0 18px 0 16px;
  }

  .admin-top-header__logo img {
    height: 60px;
  }

  .admin-top-header__section {
    font-size: 14px;
  }

  .admin-top-header__store-link {
    display: none;
  }

  .admin-top-header__menu-button {
    display: block;
  }
}
</style>
