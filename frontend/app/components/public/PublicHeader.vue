<template>
  <header class="public-header">
    <nav class="public-header__nav" aria-label="Navegación principal">
      <NuxtLink to="/" class="public-header__logo">
        <img
          src="/images/landing/logo-jogo-trinquetes.png"
          alt="Jogo Trinquetes"
        />
      </NuxtLink>
      <ul class="public-header__links">
        <li><NuxtLink to="/">Inicio</NuxtLink></li>
        <li><NuxtLink to="/catalogo">Catálogo</NuxtLink></li>
        <li><NuxtLink to="/sobre-nosotros">Sobre nosotros</NuxtLink></li>
      </ul>
      <form class="public-header__search" role="search" @submit.prevent>
        <input
          type="search"
          placeholder="Buscar videojuegos, Legos o Trading Cards…"
          aria-label="Buscar productos"
        />
      </form>
    </nav>
  </header>
</template>

<style scoped>
.public-header {
  background-color: var(--jogo-white);
  border-bottom: 1px solid var(--jogo-border);
}

.public-header__nav {
  display: flex;
  align-items: center;
  gap: 40px;
  max-width: 1440px;
  margin: 0 auto;
  padding: 12px 160px;
}

.public-header__logo img {
  display: block;
  width: 100px;
  height: 74px;
  object-fit: contain;
}

.public-header__links {
  display: flex;
  gap: 24px;
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}

.public-header__links a {
  color: var(--jogo-text);
  text-decoration: none;
}

.public-header__links a:hover,
.public-header__links a.router-link-exact-active {
  color: var(--jogo-purple);
}

.public-header__search {
  flex: 1;
  max-width: 600px;
}

.public-header__search input {
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: var(--radius-md);
  background-color: var(--jogo-surface);
  color: var(--jogo-text);
  font: inherit;
  font-size: var(--font-size-sm);
}

.public-header__search input::placeholder {
  color: var(--jogo-muted);
}

.public-header__search input:focus-visible {
  outline: 2px solid var(--color-focus);
}
</style>
