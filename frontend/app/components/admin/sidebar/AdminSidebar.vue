<script lang="ts" setup>
const links = [
  { href: "/admin/products", label: "Productos", iconClass: "fa-solid fa-box" },
  {
    href: "/admin/orders",
    label: "Pedidos",
    iconClass: "fa-solid fa-receipt",
  },
];

const mainSiteURL = "/";

// solo en telefono
const isOpen = defineModel<boolean>({ default: false });

function close() {
  isOpen.value = false;
}

const route = useRoute();
watch(() => route.fullPath, close);

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") close();
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <aside class="admin-sidebar" :class="{ 'admin-sidebar--open': isOpen }">
    <div class="admin-sidebar__backdrop" @click="close" />
    <div class="admin-sidebar__panel">
      <div class="admin-sidebar__brand">
        <img
          class="admin-sidebar__logo"
          src="/images/general/logo-jogo-trinquetes.png"
          alt="Jogo Trinquetes"
        />
        <button
          type="button"
          class="admin-sidebar__close-button"
          aria-label="Cerrar menú de administración"
          @click="close"
        >
          ×
        </button>
      </div>
      <h1 class="admin-sidebar__title">Panel administrativo</h1>
      <nav class="admin-nav">
        <div class="admin-nav__links-container">
          <AdminSidebarLink
            v-for="link in links"
            :key="link.href"
            :href="link.href"
            :label="link.label"
            :icon-class="link.iconClass"
          />
        </div>
        <div class="admin-nav__exit-container">
          <AdminSidebarExitLink
            :href="mainSiteURL"
            :label="'Volver a la tienda'"
          />
        </div>
      </nav>
    </div>
  </aside>
</template>

<style scoped>
.admin-sidebar {
  display: flex;
  width: 100%;
}

.admin-sidebar__backdrop,
.admin-sidebar__brand {
  display: none;
}

.admin-sidebar__panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 20px 12px;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
}

.admin-sidebar__title {
  padding: var(--space-2) 8px var(--space-4);
  font-size: 17px;
  font-weight: var(--font-weight-semibold);
}

.admin-nav {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: 1;
}

@media (max-width: 768px) {
  .admin-sidebar {
    display: none;
  }

  .admin-sidebar--open {
    display: block;
  }

  .admin-sidebar__backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 10;
    background-color: rgb(20 10 33 / 0.48);
  }

  .admin-sidebar__panel {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 11;
    width: 326px;
    max-width: 100vw;
    gap: var(--space-5);
    padding: var(--space-5);
    overflow-y: auto;
    background-color: var(--jogo-white);
    color: var(--jogo-text);
  }

  .admin-sidebar__brand {
    display: flex;
    gap: var(--space-5);
    align-items: flex-start;
  }

  .admin-sidebar__logo {
    width: 90px;
    height: 74px;
    object-fit: contain;
  }

  .admin-sidebar__close-button {
    padding: 0;
    background: none;
    border: none;
    font: inherit;
    font-size: 28px;
    line-height: 1.4;
    color: var(--jogo-purple);
    cursor: pointer;
  }

  .admin-sidebar__close-button:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .admin-sidebar__title {
    padding: 0;
    font-size: var(--font-size-xl);
    line-height: 1.4;
  }

  .admin-nav {
    flex: none;
    gap: var(--space-5);
  }
}
</style>
