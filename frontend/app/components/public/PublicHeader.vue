<script lang="ts" setup>
const mobileMenuId = "public-mobile-menu";

const isMenuOpen = ref(false);
const menuButton = ref<HTMLButtonElement | null>(null);

function openMenu() {
  isMenuOpen.value = true;
}

function closeMenu() {
  isMenuOpen.value = false;
  menuButton.value?.focus();
}

const headerAuthLinks = useAccountLinks();

// only logged-in clients have a cart
const { currentUser } = useCurrentUser();
const { cart } = useCart();
const isClient = computed(() => currentUser.value?.role === "client");
const cartTotal = computed(() =>
  formatCartPrice(cartTotalColones(cart.value.items)),
);
</script>

<template>
  <header class="public-header">
    <div class="public-header__bar">
      <NuxtLink to="/" class="public-header__logo">
        <img
          src="/images/general/logo-jogo-trinquetes.png"
          alt="Jogo Trinquetes"
        />
      </NuxtLink>

      <nav class="public-header__nav" aria-label="Navegación principal">
        <ul class="public-header__links">
          <li v-for="link in storeLinks" :key="link.href">
            <NuxtLink :to="link.href">{{ link.label }}</NuxtLink>
          </li>
        </ul>
      </nav>

      <PublicHeaderSearch
        class="public-header__search public-header__search--desktop"
        placeholder="Buscar videojuegos, Legos o Trading Cards…"
      />

      <NuxtLink
        v-if="isClient"
        to="/carrito"
        class="public-header__cart"
        :aria-label="`Carrito, total ${cartTotal}`"
      >
        <i class="fa-solid fa-cart-shopping" aria-hidden="true" />
        <span>Carrito · {{ cartTotal }}</span>
      </NuxtLink>

      <nav
        class="public-header__nav"
        aria-label="Navegación de gestión de usuario"
      >
        <ul class="public-header__links featured">
          <li v-for="link in headerAuthLinks" :key="link.href">
            <NuxtLink :to="link.href">{{ link.label }}</NuxtLink>
          </li>
        </ul>
      </nav>

      <button
        ref="menuButton"
        type="button"
        class="public-header__menu-button"
        aria-label="Abrir menú"
        :aria-expanded="isMenuOpen"
        :aria-controls="mobileMenuId"
        @click="openMenu"
      >
        <i class="fa-solid fa-bars" />
      </button>
    </div>

    <PublicHeaderSearch
      class="public-header__search public-header__search--mobile"
      placeholder="Buscar productos…"
    />

    <PublicMobileMenu
      :id="mobileMenuId"
      :open="isMenuOpen"
      @close="closeMenu"
    />
  </header>
</template>

<style scoped>
.public-header {
  background-color: var(--jogo-white);
  border-bottom: 1px solid var(--jogo-border);
}

.public-header__bar {
  display: flex;
  align-items: center;
  gap: 40px;
  width: min(100% - 2 * var(--space-5), 1120px);
  margin: 0 auto;
  padding-block: var(--space-3);
}

.public-header__logo {
  flex-shrink: 0;
}

.public-header__logo img {
  display: block;
  width: 100px;
  height: 74px;
  object-fit: contain;
}

.public-header__links {
  display: flex;
  gap: var(--space-5);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}

.public-header__links a {
  color: var(--jogo-text);
  text-decoration: none;
  transition: color 0.2s ease;
}

.public-header__links a:hover,
.public-header__links a.router-link-exact-active {
  color: var(--jogo-purple);
}

.featured a {
  color: var(--jogo-purple);

  &:hover,
  &.router-link-exact-active {
    color: var(--jogo-text);
  }
}

.public-header__search--desktop {
  flex: 1;
}

.public-header__cart {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-2);
  padding: 12px 16px;
  border-radius: 8px;
  background-color: var(--jogo-surface);
  color: var(--jogo-purple);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  text-decoration: none;
}

.public-header__cart:hover,
.public-header__cart.router-link-exact-active {
  background-color: #e9e0f6;
}

.public-header__cart:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.public-header__search--mobile,
.public-header__menu-button {
  display: none;
}

.public-header__menu-button {
  margin-left: auto;
  padding: var(--space-1);
  border: 0;
  background: none;
  color: var(--jogo-purple);
  font-size: var(--font-size-2xl);
  line-height: 1;
  cursor: pointer;
}

@media (max-width: 768px) {
  .public-header {
    padding-bottom: var(--space-3);
  }

  .public-header__bar {
    gap: var(--space-4);
    width: auto;
    padding: var(--space-2) 18px;
  }

  .public-header__logo img {
    width: 88px;
    height: 66px;
  }

  .public-header__nav,
  .public-header__search--desktop {
    display: none;
  }

  .public-header__menu-button,
  .public-header__search--mobile {
    display: block;
  }

  .public-header__search--mobile {
    margin-inline: 18px;
  }

  .public-header__cart {
    margin-left: auto;
    padding: 8px 10px;
    font-size: var(--font-size-sm);
  }
}
</style>
