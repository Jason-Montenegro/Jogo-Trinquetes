<script lang="ts" setup>
import type { HorizontalBarRow } from "~/utils/apiReports";

// Horizontal bars on one shared scale, one row per item, with an optional target
// marker per row. Bars grow from zero, so negative values grow to the left.
// Each row shows its details on hover and on keyboard focus; the page's table
// keeps every value readable without either.

const props = defineProps<{
  label: string; // accessible name of the chart
  rows: HorizontalBarRow[];
  formatTick: (value: number) => string;
  title?: string;
  valueName?: string; // legend name of the bars, shown only with targets
  targetName?: string; // legend name of the markers
}>();

const hasTargets = computed(() =>
  props.rows.some((row) => row.target !== null && row.target !== undefined),
);

// a step of 1, 2, 2.5 or 5 times a power of ten, so ticks are round numbers
function niceStep(span: number): number {
  const raw = span / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * power >= raw)!;
  return step * power;
}

const ticks = computed(() => {
  const values = props.rows.flatMap((row) =>
    [row.value, row.target].filter(
      (value): value is number => typeof value === "number",
    ),
  );
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  if (low === high) return [0, 1];
  const step = niceStep(high - low);
  const first = Math.floor(low / step) * step;
  const last = Math.ceil(high / step) * step;
  const result: number[] = [];
  for (let tick = first; tick <= last + step / 2; tick += step)
    result.push(Math.round(tick * 1e6) / 1e6);
  return result;
});
const domain = computed(() => ({
  low: ticks.value[0]!,
  high: ticks.value[ticks.value.length - 1]!,
}));
const negative = computed(() => domain.value.low < 0);

// position on the plot, 0-100 %
const at = (value: number) =>
  ((value - domain.value.low) / (domain.value.high - domain.value.low)) * 100;

function bar(value: number) {
  const zero = at(0);
  const end = at(value);
  return {
    left: `${Math.min(zero, end)}%`,
    width: `${Math.abs(end - zero)}%`,
  };
}

// the label sits past the end of the bar, on the side it grows to; a target
// marker just past that end would sit under it, so then it starts after the marker
function valueLabel(row: HorizontalBarRow) {
  const value = row.value ?? 0;
  let end = at(value);
  if (typeof row.target === "number") {
    const target = at(row.target);
    const ahead = value < 0 ? end - target : target - end;
    if (ahead > 0 && ahead < 12) end = target;
  }
  return value < 0
    ? { right: `calc(${100 - end}% + 8px)` }
    : { left: `calc(${end}% + 8px)` };
}

// the card opens at the end of the bar, kept inside the plot
const tipLeft = (row: HorizontalBarRow) =>
  `${Math.min(Math.max(at(row.value ?? 0), 0), 72)}%`;

const describe = (row: HorizontalBarRow) =>
  [row.label, row.valueText, ...row.details].join(". ");
</script>

<template>
  <figure
    class="hbars"
    :class="{ 'hbars--negative': negative }"
    :aria-label="label"
  >
    <figcaption v-if="title || hasTargets" class="hbars__caption">
      <span v-if="title" class="hbars__title">{{ title }}</span>
      <ul v-if="hasTargets" class="hbars__legend">
        <li>
          <span class="hbars__key hbars__key--bar" aria-hidden="true" />
          {{ valueName }}
        </li>
        <li>
          <span class="hbars__key hbars__key--target" aria-hidden="true" />
          {{ targetName }}
        </li>
      </ul>
    </figcaption>

    <ul class="hbars__rows">
      <li
        v-for="row in rows"
        :key="row.key"
        class="hbars__row"
        :class="{ 'hbars__row--muted': row.muted }"
        tabindex="0"
        :aria-label="describe(row)"
      >
        <span class="hbars__label" aria-hidden="true">{{ row.label }}</span>
        <span class="hbars__plot" aria-hidden="true">
          <span
            v-for="tick in ticks"
            :key="tick"
            class="hbars__grid"
            :class="{ 'hbars__grid--zero': tick === 0 }"
            :style="{ left: `${at(tick)}%` }"
          />
          <span
            v-if="row.value !== null && row.value !== 0"
            class="hbars__bar"
            :class="{ 'hbars__bar--negative': row.value < 0 }"
            :style="bar(row.value)"
          />
          <span
            v-if="row.target !== null && row.target !== undefined"
            class="hbars__target"
            :style="{ left: `${at(row.target)}%` }"
          />
          <span class="hbars__value" :style="valueLabel(row)">{{
            row.valueText
          }}</span>
          <span class="hbars__tip" :style="{ left: tipLeft(row) }">
            <strong>{{ row.valueText }}</strong>
            <span>{{ row.label }}</span>
            <span v-for="detail in row.details" :key="detail">{{
              detail
            }}</span>
          </span>
        </span>
      </li>
    </ul>

    <div class="hbars__axis" aria-hidden="true">
      <span />
      <span class="hbars__plot hbars__plot--axis">
        <span
          v-for="(tick, index) in ticks"
          :key="tick"
          class="hbars__tick"
          :class="{
            'hbars__tick--key':
              tick === 0 || index === 0 || index === ticks.length - 1,
          }"
          :style="{ left: `${at(tick)}%` }"
          >{{ formatTick(tick) }}</span
        >
      </span>
    </div>
  </figure>
</template>

<style scoped>
.hbars {
  /* the brand's chart purple and an orange target, validated together for
     contrast and color-blind separation against the white surface */
  --hbars-series: var(--purple-700);
  --hbars-target: #f47230;
  --hbars-muted: color-mix(in srgb, var(--jogo-muted) 35%, var(--jogo-white));
  --hbars-grid: color-mix(in srgb, var(--jogo-border) 55%, var(--jogo-white));
  --hbars-zero: color-mix(in srgb, var(--jogo-muted) 45%, var(--jogo-white));
  --hbars-label-width: 9.5rem;
  --hbars-room: 5.5rem; /* space past the bars for their values */
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
  margin: 0;
}

.hbars__caption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2) var(--space-4);
}

.hbars__title {
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.hbars__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  list-style: none;
  font-size: 13px;
  color: var(--jogo-muted);
}

.hbars__legend li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.hbars__key--bar {
  width: 14px;
  height: 10px;
  background-color: var(--hbars-series);
  border-radius: 2px;
}

.hbars__key--target {
  width: 3px;
  height: 14px;
  background-color: var(--hbars-target);
  border-radius: 2px;
}

.hbars__rows {
  list-style: none;
}

.hbars__row,
.hbars__axis {
  display: grid;
  grid-template-columns: var(--hbars-label-width) minmax(0, 1fr);
  align-items: center;
  column-gap: var(--space-3);
}

.hbars__row {
  position: relative;
  border-radius: var(--radius-sm);
  outline: none;
}

.hbars__row:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.hbars__label {
  font-size: 14px;
  line-height: 1.3;
  color: var(--jogo-text);
  overflow-wrap: anywhere;
}

.hbars__plot {
  position: relative;
  height: 36px;
  margin-right: var(--hbars-room);
}

.hbars--negative .hbars__plot {
  margin-left: var(--hbars-room);
}

.hbars__grid {
  position: absolute;
  inset-block: 0;
  width: 1px;
  background-color: var(--hbars-grid);
}

.hbars__grid--zero {
  background-color: var(--hbars-zero);
}

.hbars__bar {
  position: absolute;
  top: 9px;
  height: 18px;
  background-color: var(--hbars-series);
  border-radius: 0 4px 4px 0; /* rounded at the data end, square at zero */
  transition: filter 0.15s;
}

.hbars__bar--negative {
  border-radius: 4px 0 0 4px;
}

.hbars__target {
  position: absolute;
  top: 5px;
  width: 4px;
  height: 26px;
  margin-left: -2px;
  background-color: var(--hbars-target);
  border-radius: 2px;
  box-shadow: 0 0 0 2px var(--jogo-white);
}

.hbars__value {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  font-variant-numeric: tabular-nums;
  color: var(--jogo-text);
  white-space: nowrap;
}

.hbars__row--muted .hbars__bar,
.hbars__row--muted .hbars__target {
  background-color: var(--hbars-muted);
}

.hbars__row--muted .hbars__label,
.hbars__row--muted .hbars__value {
  color: var(--jogo-muted);
}

.hbars__row:hover .hbars__bar,
.hbars__row:focus-visible .hbars__bar {
  filter: brightness(1.15);
}

.hbars__tip {
  position: absolute;
  bottom: calc(100% - 4px);
  z-index: 2;
  display: none;
  flex-direction: column;
  gap: 2px;
  min-width: 11rem;
  padding: 8px 12px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  box-shadow: 0 4px 16px rgb(36 18 61 / 0.12);
  font-size: 12px;
  color: var(--jogo-muted);
  white-space: nowrap;
  pointer-events: none;
}

.hbars__tip strong {
  font-size: 15px;
  color: var(--jogo-text);
}

/* any focus, so a tap on a phone opens it too */
.hbars__row:hover .hbars__tip,
.hbars__row:focus .hbars__tip {
  display: flex;
}

.hbars__plot--axis {
  height: 20px;
}

.hbars__tick {
  position: absolute;
  top: 2px;
  transform: translateX(-50%);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--jogo-muted);
  white-space: nowrap;
}

/* phones: the name goes above its bar so the bar gets the whole width, and
   the axis keeps only its ends and zero */
@media (max-width: 768px) {
  .hbars {
    --hbars-room: 3.75rem;
  }

  .hbars__row,
  .hbars__axis {
    grid-template-columns: minmax(0, 1fr);
  }

  .hbars__axis > :first-child {
    display: none;
  }

  .hbars__label {
    padding-top: var(--space-2);
    font-size: 13px;
  }

  .hbars__plot {
    height: 30px;
  }

  .hbars__plot--axis {
    height: 20px;
  }

  .hbars__bar {
    top: 6px;
  }

  .hbars__target {
    top: 2px;
  }

  .hbars__tick:not(.hbars__tick--key) {
    display: none;
  }

  .hbars__tip {
    left: 0 !important; /* over the inline position: phones have no room to its right */
  }
}
</style>
