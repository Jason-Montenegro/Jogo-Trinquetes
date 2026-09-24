<script lang="ts" setup>
const links = [
  { href: "/admin", label: "Inicio", iconClass: "fa-solid fa-house" },
  { href: "/admin/products", label: "Productos", iconClass: "fa-solid fa-box" },
  {
    href: "/admin/inventory",
    label: "Inventario",
    iconClass: "fa-solid fa-warehouse",
  },
  {
    href: "/admin/orders",
    label: "Órdenes Activas",
    iconClass: "fa-solid fa-list",
  },
  { href: "/admin/clients", label: "Clientes", iconClass: "fa-solid fa-users" },
  {
    href: "/admin/analytics",
    label: "Reportes y Analíticas",
    iconClass: "fa-solid fa-chart-bar",
  },
  {
    href: "/admin/product-promotions",
    label: "Promociones",
    iconClass: "fa-solid fa-tags",
  },
];

const mainSiteURL = "/";

const isNavOpen = ref(false);
function toggleNavbar() {
  isNavOpen.value = !isNavOpen.value;
}
</script>

<template>
  <aside class="admin-sidebar">
    <div class="admin-sidebar__header">
      <h1 class="admin-sidebar__title">Panel Administrativo</h1>
      <button
        type="button"
        class="admin-sidebar__toggle-button"
        :aria-expanded="isNavOpen"
        aria-label="Alternar menú de administración"
        @click="toggleNavbar"
      >
        <i class="fa-solid" :class="isNavOpen ? 'fa-xmark' : 'fa-bars'" />
      </button>
    </div>
    <nav class="admin-nav" :class="{ 'admin-nav--open': isNavOpen }">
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
        <AdminSidebarExitLink :href="mainSiteURL" :label="'Volver al Sitio'" />
      </div>
    </nav>
  </aside>
</template>

<style scoped>
.admin-sidebar__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  padding: var(--space-2) var(--space-4);
}

.admin-sidebar {
  width: 100%;
  height: 100%;
  background-color: var(--admin-color-sidebar-bg);
  color: var(--admin-color-sidebar-text);
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  border-right: 1px solid var(--admin-color-sidebar-text);
}

.admin-nav {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}

.admin-sidebar__toggle-button {
  display: none;
  background: none;
  border: none;
  color: var(--admin-color-sidebar-text);
  font-size: var(--font-size-lg);
  cursor: pointer;
}

@media (max-width: 768px) {
  .admin-sidebar {
    width: 100%;
    height: auto;
    overflow-y: visible;
    justify-content: flex-start;
    padding: var(--space-2);
    border-right: none;
    border-bottom: 1px solid var(--admin-color-sidebar-text);
  }

  .admin-sidebar__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .admin-nav {
    display: none;
    height: auto;
    overflow: visible;
  }

  .admin-nav--open {
    display: flex;
  }

  .admin-sidebar__toggle-button {
    display: block;
    padding-right: var(--space-2);
  }
}
</style>
