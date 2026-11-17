<script lang="ts" setup>
import type { SalesPeriodRow } from "~/utils/apiReports";

// Amount per period; the last period stands out
// If there are many periods the amounts are only in each bar's tooltip and the chart scrolls sideways.
const props = defineProps<{
  title: string;
  rows: SalesPeriodRow[];
}>();

const max = computed(() => Math.max(...props.rows.map((row) => row.amount), 0));
const showValues = computed(() => props.rows.length <= 12);

function height(amount: number) {
  if (max.value === 0) return "0%";
  return `${Math.max((amount / max.value) * 100, amount > 0 ? 2 : 0)}%`;
}
</script>

<template>
  <section class="bar-chart">
    <h3 class="bar-chart__title">{{ title }}</h3>
    <div class="bar-chart__scroll">
      <ol
        class="bar-chart__bars"
        :class="{ 'bar-chart__bars--dense': !showValues }"
      >
        <li
          v-for="(row, index) in rows"
          :key="row.range"
          class="bar-chart__item"
          :title="`${row.label}: ${formatPrice(row.amount)}`"
        >
          <div class="bar-chart__track">
            <span v-if="showValues" class="bar-chart__value">
              {{ formatColonesShort(row.amount) }}
            </span>
            <span
              class="bar-chart__bar"
              :class="{ 'bar-chart__bar--current': index === rows.length - 1 }"
              :style="{ height: height(row.amount) }"
            />
          </div>
          <span class="bar-chart__label">
            <span class="bar-chart__label-long">{{ row.label }}</span>
            <span class="bar-chart__label-short">{{ row.shortLabel }}</span>
          </span>
          <span class="visually-hidden">{{ formatPrice(row.amount) }}</span>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.bar-chart {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-5);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.bar-chart__title {
  font-size: 18px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
  color: var(--jogo-ink-purple);
}

.bar-chart__scroll {
  overflow-x: auto;
}

.bar-chart__bars {
  display: flex;
  gap: var(--space-2);
  min-width: 100%;
  list-style: none;
}

.bar-chart__item {
  display: flex;
  flex: 1 0 64px;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.bar-chart__bars--dense .bar-chart__item {
  flex-basis: 40px;
}

.bar-chart__track {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 220px;
}

.bar-chart__value {
  font-size: 12px;
  color: var(--jogo-muted);
  white-space: nowrap;
}

.bar-chart__bar {
  width: min(56px, 100%);
  background-color: #b8a0d9;
  border-radius: 4px 4px 0 0;
}

.bar-chart__bar--current {
  background-color: var(--jogo-purple);
}

.bar-chart__label {
  font-size: 12px;
  font-weight: var(--font-weight-medium);
  color: var(--jogo-text);
  white-space: nowrap;
}

.bar-chart__label-short,
.bar-chart__bars--dense .bar-chart__label-long {
  display: none;
}

.bar-chart__bars--dense .bar-chart__label-short {
  display: inline;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 768px) {
  .bar-chart {
    padding: 18px;
  }

  .bar-chart__bars {
    gap: 6px;
  }

  .bar-chart__item,
  .bar-chart__bars--dense .bar-chart__item {
    flex: 1 0 22px;
  }

  .bar-chart__track {
    height: 130px;
  }

  .bar-chart__value,
  .bar-chart__label-long {
    display: none;
  }

  .bar-chart__label-short {
    display: inline;
  }
}
</style>
