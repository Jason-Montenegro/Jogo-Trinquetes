<script lang="ts" setup>
// pctg change from the period before: green up, red down.
const props = defineProps<{
  change: number | null;
  previousAmount: number | null;
}>();

const tone = computed(() => {
  if (props.change === null || props.change === 0) return "neutral";
  return props.change > 0 ? "up" : "down";
});

const description = computed(() => {
  const { change } = props;
  if (change === null || change === 0) return undefined;
  return `${change > 0 ? "Subió" : "Bajó"} ${formatChange(change)}`;
});
</script>

<template>
  <span class="report-change" :class="`report-change--${tone}`">
    <template v-if="previousAmount === null">Sin período anterior</template>
    <template v-else-if="change === null">Sin ventas previas</template>
    <template v-else>
      <span v-if="description" class="visually-hidden">{{ description }}</span>
      <span :aria-hidden="description ? 'true' : undefined">
        <template v-if="tone === 'up'">▲ </template>
        <template v-else-if="tone === 'down'">▼ </template>
        {{ formatChange(change) }}
      </span>
    </template>
  </span>
</template>

<style scoped>
.report-change {
  display: inline-block;
  padding: 3px 10px;
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  white-space: nowrap;
}

.report-change--up {
  background-color: var(--color-success-subtle);
  color: var(--color-success);
}

.report-change--down {
  background-color: var(--color-danger-subtle);
  color: var(--color-danger);
}

.report-change--neutral {
  background-color: var(--jogo-lavender);
  color: var(--jogo-purple);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
