<script lang="ts" setup>
const isMenuOpen = ref(false);
</script>

<template>
  <div class="admin-layout">
    <AdminHeader :menu-open="isMenuOpen" @open-menu="isMenuOpen = true" />
    <AdminMobileNav />
    <div class="admin-body">
      <div class="admin-header">
        <AdminSidebar v-model="isMenuOpen" />
      </div>
      <main class="admin-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.admin-body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.admin-header {
  display: flex;
  width: 225px;
  flex-shrink: 0;
  overflow-y: auto;
}

.admin-content {
  flex: 1;
  height: 100%;
  overflow-y: auto;
  background-color: var(--jogo-white);
}

@media (max-width: 768px) {
  .admin-layout {
    height: auto;
    min-height: 100vh;
  }

  .admin-body {
    flex-direction: column;
  }

  /* The sidebar is a fixed slide-in menu on mobile. */
  .admin-header {
    display: contents;
  }

  .admin-content {
    width: 100%;
    height: auto;
  }
}
</style>
