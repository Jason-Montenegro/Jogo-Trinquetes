<template>
  <div class="admin-layout">
    <div class="admin-header">
      <AdminSidebar />
    </div>
    <main class="admin-content">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.admin-layout {
  display: flex;
  height: 100vh;
}

.admin-header {
  width: clamp(250px, 20vw, 300px);
  flex-shrink: 0;
  height: 100%;
  overflow-y: auto;
}

.admin-content {
  flex: 1;
  height: 100%;
  overflow-y: auto;
}

@media (max-width: 768px) {
  .admin-layout {
    flex-direction: column;
    height: auto;
    min-height: 100vh;
  }

  .admin-header {
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .admin-content {
    width: 100%;
    height: auto;
  }
}
</style>
