<script lang="ts" setup>
// Parent of every report, so the "Reportes" link stays active on all of them.
definePageMeta({
  layout: "admin",
  middleware: "admin",
});
</script>

<template>
  <NuxtPage />
</template>
