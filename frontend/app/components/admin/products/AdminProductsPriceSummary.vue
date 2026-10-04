<script lang="ts" setup>
defineProps<{
  importCost: string;
  totalCost: string;
  priceWithoutVat: string;
  vatRate: string;
  priceWithVat: string;
  priceColones: string;
  exchangeNote: string;
}>();
</script>

<template>
  <section class="price-summary" aria-labelledby="price-summary-title">
    <h2 id="price-summary-title" class="price-summary__title">
      Resumen del precio
    </h2>
    <p class="price-summary__hint">
      Se actualiza automáticamente. Estos valores no se editan.
    </p>
    <dl class="price-summary__grid">
      <div class="price-summary__item">
        <dt class="price-summary__label">Costo de importación</dt>
        <dd class="price-summary__value">{{ importCost }}</dd>
      </div>
      <div class="price-summary__item">
        <dt class="price-summary__label">Costo total del producto</dt>
        <dd class="price-summary__value">{{ totalCost }}</dd>
      </div>
      <div class="price-summary__item">
        <dt class="price-summary__label">Precio de venta sin IVA</dt>
        <dd class="price-summary__value">{{ priceWithoutVat }}</dd>
      </div>
      <div class="price-summary__item">
        <dt class="price-summary__label">IVA fijo</dt>
        <dd class="price-summary__value">{{ vatRate }}</dd>
      </div>
      <div class="price-summary__item">
        <dt class="price-summary__label">Precio final con IVA</dt>
        <dd class="price-summary__value">{{ priceWithVat }}</dd>
      </div>
      <div class="price-summary__item">
        <dt class="price-summary__label">Precio público en colones</dt>
        <dd class="price-summary__value">{{ priceColones }}</dd>
      </div>
    </dl>
    <p class="price-summary__hint">{{ exchangeNote }}</p>
  </section>
</template>

<style scoped>
.price-summary {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: var(--space-5);
  background-color: var(--jogo-surface);
  border-radius: 16px;
  line-height: 1.4;
}

.price-summary__title {
  font-size: 22px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.price-summary__hint {
  font-size: 14px;
  color: var(--jogo-muted);
}

.price-summary__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
}

.price-summary__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  background-color: var(--jogo-white);
  border-radius: var(--radius-md);
}

.price-summary__label {
  font-size: 14px;
  color: var(--jogo-muted);
}

.price-summary__value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

@media (max-width: 768px) {
  .price-summary {
    padding: 20px;
  }

  .price-summary__grid {
    grid-template-columns: 1fr;
  }
}
</style>
