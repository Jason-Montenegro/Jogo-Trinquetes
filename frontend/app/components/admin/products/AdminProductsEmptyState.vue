<script lang="ts" setup>
defineProps<{
  title: string;
  description: string;
  actionLabel: string;
  wideAction?: boolean;
}>();

defineEmits<{
  action: [];
}>();
</script>

<template>
  <section class="empty-state">
    <h3 class="empty-state__title">{{ title }}</h3>
    <p class="empty-state__description">{{ description }}</p>
    <button
      type="button"
      class="empty-state__action"
      :class="{ 'empty-state__action--wide': wideAction }"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </button>
  </section>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-10) 48px;
  background-color: var(--jogo-surface);
  border-radius: var(--radius-lg);
  text-align: center;
}

.empty-state__title {
  font-size: 28px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-text);
}

.empty-state__description {
  line-height: 1.4;
  color: var(--jogo-muted);
}

.empty-state__action {
  width: 240px;
  max-width: 100%;
  padding: var(--space-3);
  background-color: var(--jogo-purple);
  border: none;
  border-radius: var(--radius-md);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-white);
  cursor: pointer;
}

.empty-state__action--wide {
  width: 300px;
}

.empty-state__action:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .empty-state {
    padding: var(--space-8) var(--space-4);
  }

  .empty-state__title {
    font-size: var(--font-size-2xl);
  }

  .empty-state__action,
  .empty-state__action--wide {
    width: 100%;
  }
}
</style>
