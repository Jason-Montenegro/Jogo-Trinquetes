<script setup lang="ts">
const { setCurrentUser } = inject(PROVIDE_CURRENT_USER_KEY)!;
const auth = useAuthActions();
const router = useRouter();

onMounted(async () => {
  try {
    await auth.logout();
  } finally {
    setCurrentUser(null);
    router.push("/");
  }
});
</script>

<template>
  <h1>Cerrando sesión...</h1>
</template>
