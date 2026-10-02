<template>
  <div class="public-layout">
    <PublicHeader />
    <main>
      <slot />
    </main>
    <PublicFooter />
  </div>
</template>

<style scoped>
.public-layout {
  background-color: var(--jogo-white);
  color: var(--jogo-text);
}
</style>
