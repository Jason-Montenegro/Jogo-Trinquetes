<template>
  <header class="admin-top-header">
    <NuxtLink to="/admin" class="admin-top-header__logo">
      <img
        src="/images/landing/logo-jogo-trinquetes.png"
        alt="Jogo Trinquetes"
      />
    </NuxtLink>
    <span class="admin-top-header__section">Administración</span>
    <NuxtLink to="/" class="admin-top-header__store-link"
      >Ver tienda →</NuxtLink
    >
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

@media (max-width: 768px) {
  .admin-top-header {
    display: none;
  }
}
</style>
