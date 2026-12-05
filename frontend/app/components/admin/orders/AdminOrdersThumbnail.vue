<script setup lang="ts">
const props = defineProps<{ src?: string | null }>();
const image = ref<HTMLImageElement | null>(null);
const failed = ref(false);
const logo = "/images/general/logo-jogo-trinquetes.png";

watch(
  () => props.src,
  () => {
    failed.value = false;
  },
);
onMounted(() => {
  if (image.value?.complete && !image.value.naturalWidth) failed.value = true;
});
</script>

<template>
  <img
    ref="image"
    class="order-thumbnail"
    :src="failed ? logo : src || logo"
    alt=""
    @error="failed = true"
  />
</template>

<style scoped>
.order-thumbnail {
  display: block;
  border-radius: var(--radius-md);
  background: var(--jogo-surface);
  object-fit: contain;
}
</style>
