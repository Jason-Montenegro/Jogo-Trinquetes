<script setup lang="ts">
type CurrentUser = ApiAuthLoginResponse["user"];

const currentUser = ref<CurrentUser | null>(null);
const setCurrentUser = (userData: CurrentUser) => {
  currentUser.value = { ...userData };
};

provide(PROVIDE_CURRENT_USER_KEY, { currentUser, setCurrentUser });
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
