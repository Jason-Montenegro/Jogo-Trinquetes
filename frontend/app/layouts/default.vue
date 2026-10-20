<script setup lang="ts">
await useCurrentUser().fetchCurrentUser();
</script>

<template>
  <div class="public-layout">
    <PublicHeader />
    <main class="public-layout__content">
      <slot />
    </main>
    <PublicFooter />
  </div>
</template>

<style scoped>
.public-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: var(--jogo-white);
  color: var(--jogo-text);
}

.public-layout__content {
  flex: 1;
}
</style>
