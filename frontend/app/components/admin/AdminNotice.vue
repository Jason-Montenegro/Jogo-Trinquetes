<template>
  <p class="admin-notice"><slot /></p>
</template>

<style scoped>
.admin-notice {
  padding: var(--space-4);
  background-color: var(--jogo-lavender);
  border-radius: var(--radius-md);
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-purple);
}
</style>
