<script setup lang="ts">
const { currentUser, fetchCurrentUser } = useCurrentUser();
const { cart, fetchCart } = useCart();
await fetchCurrentUser();

// the header counter follows the logged-in client; another user starts with an empty cart
const refreshCart = async () => {
  if (currentUser.value?.role === "client") await fetchCart();
  else cart.value = EMPTY_CART;
};
await refreshCart();
watch(() => currentUser.value?.username, refreshCart);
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
