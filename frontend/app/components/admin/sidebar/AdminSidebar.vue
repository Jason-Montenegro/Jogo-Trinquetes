<script lang="ts" setup>
const links = [
  { href: "/admin/products", label: "Productos", iconClass: "fa-solid fa-box" },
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
      <h1 class="admin-sidebar__title">Panel administrativo</h1>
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
        <AdminSidebarExitLink
          :href="mainSiteURL"
          :label="'Volver a la tienda'"
        />
      </div>
    </nav>
  </aside>
</template>

<style scoped>
.admin-sidebar__title {
  font-size: 17px;
  font-weight: var(--font-weight-semibold);
  padding: var(--space-2) 8px var(--space-4);
}

.admin-sidebar {
  width: 100%;
  min-height: 100%;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
}

.admin-nav {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: 1;
}

.admin-sidebar__toggle-button {
  display: none;
  background: none;
  border: none;
  color: var(--jogo-white);
  font-size: var(--font-size-lg);
  cursor: pointer;
}

@media (max-width: 768px) {
  .admin-sidebar {
    min-height: 0;
    padding: var(--space-2);
  }

  .admin-sidebar__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .admin-nav {
    display: none;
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
