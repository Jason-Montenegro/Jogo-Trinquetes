<script lang="ts" setup>
import type { AdminOrderItem } from "~/data/adminOrders";

defineProps<{
  item: AdminOrderItem;
}>();
</script>

<template>
  <div class="product-row">
    <img class="product-row__image" :src="item.image" :alt="item.name" />
    <div class="product-row__info">
      <p class="product-row__name">{{ item.name }}</p>
      <p v-if="item.productDeleted" class="product-row__deleted">
        Producto eliminado
      </p>
      <p class="product-row__quantity">
        {{ item.quantity }} {{ item.quantity === 1 ? "unidad" : "unidades" }}
      </p>
    </div>
    <p class="product-row__subtotal">{{ formatPrice(item.subtotal) }}</p>
  </div>
</template>

<style scoped>
.product-row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  line-height: 1.45;
}

.product-row__image {
  flex: none;
  width: 56px;
  height: 64px;
  object-fit: contain;
  border-radius: 6px;
}

.product-row__info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.product-row__name {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

.product-row__deleted {
  align-self: flex-start;
  padding: 0 var(--space-2);
  background-color: var(--jogo-surface);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-sm);
  font-size: 12px;
  color: var(--jogo-muted);
}

.product-row__quantity {
  font-size: 13px;
  color: var(--jogo-muted);
}

.product-row__subtotal {
  flex: none;
  width: 108px;
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  text-align: right;
  color: var(--jogo-text);
}

@media (max-width: 768px) {
  .product-row {
    gap: var(--space-3);
  }

  .product-row__image {
    width: 48px;
    height: 56px;
  }

  .product-row__name {
    font-size: 14px;
  }

  .product-row__subtotal {
    width: 90px;
    font-size: 13px;
  }
}
</style>
