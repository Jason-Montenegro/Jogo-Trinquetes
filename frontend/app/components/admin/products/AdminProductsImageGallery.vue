<script lang="ts" setup>
export interface AdminProductImage {
  id: string;
  url: string;
}

defineProps<{
  images: AdminProductImage[];
  principalId: string | null;
}>();

defineEmits<{
  "make-principal": [id: string];
  remove: [id: string];
}>();
</script>

<template>
  <ul class="gallery">
    <li
      v-for="image in images"
      :key="image.id"
      class="gallery__item"
      :class="{ 'gallery__item--principal': image.id === principalId }"
    >
      <img class="gallery__image" :src="image.url" alt="" />
      <p v-if="image.id === principalId" class="gallery__principal">
        Principal
      </p>
      <button
        v-else
        type="button"
        class="gallery__make-principal"
        @click="$emit('make-principal', image.id)"
      >
        Hacer principal
      </button>
      <button
        type="button"
        class="gallery__remove"
        @click="$emit('remove', image.id)"
      >
        Quitar
      </button>
    </li>
  </ul>
</template>

<style scoped>
.gallery {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.gallery__item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  width: 220px;
  padding: calc(var(--space-3) - 1px);
  background-color: var(--jogo-surface);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.gallery__item--principal {
  padding: calc(var(--space-3) - 2px);
  border: 2px solid var(--jogo-purple);
}

.gallery__image {
  display: block;
  width: 100%;
  height: 140px;
  object-fit: contain;
}

.gallery__principal {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-text);
}

.gallery__make-principal,
.gallery__remove {
  padding: 0;
  background: none;
  border: none;
  font: inherit;
  font-size: var(--font-size-xs);
  line-height: 1.4;
  color: var(--jogo-purple);
  cursor: pointer;
}

.gallery__make-principal {
  font-weight: var(--font-weight-medium);
}

.gallery__make-principal:focus-visible,
.gallery__remove:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .gallery__item {
    width: 100%;
  }
}
</style>
