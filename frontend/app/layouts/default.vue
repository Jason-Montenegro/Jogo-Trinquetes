<script setup lang="ts">
const auth = useAuthActions();

const { data: currentUser } = await useAsyncData(
  "current-user",
  async () => {
    try {
      const { user } = await auth.getSession();
      return user;
    } catch {
      return null; // no current session
    }
  },
  { default: () => null },
);

const setCurrentUser = (userData: CurrentUser | null) => {
  currentUser.value = userData ? { ...userData } : null;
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
