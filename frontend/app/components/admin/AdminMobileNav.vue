<template>
  <nav class="admin-mobile-nav" aria-label="Secciones de administración">
    <NuxtLink
      v-for="section in adminSections"
      :key="section.href"
      :to="section.href"
      class="admin-mobile-nav__link"
    >
      {{ section.label }}
    </NuxtLink>
  </nav>
</template>

<style scoped>
/* Only on phones; desktop has the sidebar. */
.admin-mobile-nav {
  display: none;
}

@media (max-width: 768px) {
  .admin-mobile-nav {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: 56px;
    padding: 0 18px;
    overflow-x: auto;
    background-color: var(--jogo-lavender);
  }

  .admin-mobile-nav__link {
    flex-shrink: 0;
    font-size: 14px;
    font-weight: var(--font-weight-medium);
    line-height: 1.45;
    color: var(--jogo-purple);
    text-decoration: none;
  }

  .admin-mobile-nav__link.router-link-active {
    font-weight: var(--font-weight-bold);
    text-decoration: underline;
    text-underline-offset: 6px;
  }

  .admin-mobile-nav__link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }
}
</style>
