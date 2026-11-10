<script lang="ts" setup>
import type { AdminProduct } from "~/data/adminProducts";

const props = defineProps<{
  product: AdminProduct;
}>();

defineEmits<{
  deactivate: [];
  reactivate: [];
}>();

const lowStock = computed(
  () => props.product.stock > 0 && props.product.stock < 5,
);
const formattedPrice = computed(() => `$${props.product.price.toFixed(2)} USD`);
const detailRoute = computed(() => ({
  name: "AdminProductDetail",
  params: { id: props.product.id },
}));
</script>

<template>
  <article class="product-card">
    <div class="product-card__image">
      <img v-if="product.image" :src="product.image" alt="" />
      <div v-else class="product-card__placeholder" aria-hidden="true">
        <span class="product-card__frame product-card__frame--back" />
        <span class="product-card__frame product-card__frame--front">
          <span class="product-card__frame-inner" />
        </span>
      </div>
    </div>
    <!-- The name link is stretched over the whole card (see ::after below),
         so clicking anywhere opens the detail; the actions sit above it. -->
    <h3 class="product-card__name">
      <NuxtLink :to="detailRoute" class="product-card__link">
        {{ product.name }}
      </NuxtLink>
    </h3>
    <p class="product-card__meta">{{ product.sku }}</p>
    <!-- These rows are always rendered (hidden when they don't apply) so
         every card keeps the same height and the prices line up. -->
    <p
      class="product-card__stock-alert"
      :class="{ 'product-card__slot--empty': !lowStock }"
    >
      ¡Quedan pocas existencias!
    </p>
    <p v-if="product.stock > 0" class="product-card__meta">
      Existencias: {{ product.stock }}
    </p>
    <p v-else class="product-card__nostock-alert">No quedan existencias</p>
    <p
      class="product-card__tag"
      :class="{ 'product-card__slot--empty': !product.allowsBackToBack }"
    >
      Disponible a contrapedido
    </p>
    <p class="product-card__price">{{ formattedPrice }}</p>
    <p
      class="product-card__status"
      :class="{
        'product-card__status--inactive': product.status === 'Inactivo',
      }"
    >
      {{ product.status }}
    </p>
    <div class="product-card__actions">
      <NuxtLink
        :to="detailRoute"
        class="product-card__action"
        :aria-label="`Ver ${product.name}`"
      >
        <img src="/images/admin/icons/view.svg" alt="" width="19" height="19" />
      </NuxtLink>
      <NuxtLink
        :to="`/admin/products/${product.id}/edit`"
        class="product-card__action"
        :aria-label="`Editar ${product.name}`"
      >
        <img src="/images/admin/icons/edit.svg" alt="" width="19" height="19" />
      </NuxtLink>
      <button
        v-if="product.status === 'Activo'"
        type="button"
        class="product-card__action"
        :aria-label="`Desactivar ${product.name}`"
        @click="$emit('deactivate')"
      >
        <img
          src="/images/admin/icons/deactivate.svg"
          alt=""
          width="19"
          height="19"
        />
      </button>
      <button
        v-else
        type="button"
        class="product-card__action"
        :aria-label="`Reactivar ${product.name}`"
        @click="$emit('reactivate')"
      >
        <img
          src="/images/admin/icons/reactivate.svg"
          alt=""
          width="19"
          height="19"
        />
      </button>
    </div>
  </article>
</template>

<style scoped>
.product-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 344px;
  padding: 13px 15px 16px;
  background-color: var(--jogo-white);
  border: 1px solid #d9d9d9;
  border-radius: 9px;
  cursor: pointer;
  transition: box-shadow 0.15s ease;
}

.product-card:hover {
  box-shadow: 0 2px 8px rgb(0 0 0 / 12%);
}

.product-card:has(.product-card__link:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.product-card__link {
  color: inherit;
  text-decoration: none;
  outline: none;
}

.product-card__link::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
}

.product-card__image {
  height: 147px;
  margin: 0 -2px;
  border-radius: 5px;
}

.product-card__image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 5px;
}

.product-card__placeholder {
  position: relative;
  height: 100%;
  background-color: var(--jogo-surface);
  border-radius: 5px;
}

.product-card__frame {
  position: absolute;
  border-radius: 2px;
}

.product-card__frame--back {
  top: 37px;
  left: 64px;
  width: 94px;
  height: 66px;
  background-color: #d6d6d6;
}

.product-card__frame--front {
  top: 52px;
  left: 82px;
  width: 100px;
  height: 70px;
  background-color: #e0e0e0;
}

.product-card__frame-inner {
  position: absolute;
  top: 9px;
  left: 9px;
  width: 82px;
  height: 53px;
  background-color: #f7f7f7;
  border-radius: 1px;
}

.product-card__name {
  min-height: 45px;
  margin-top: 8px;
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  line-height: normal;
  color: #212121;
}

.product-card__meta {
  font-size: 13px;
  line-height: normal;
  color: #636363;
}

.product-card__stock-alert {
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  line-height: normal;
  color: var(--jogo-purple);
}

.product-card__nostock-alert {
  font-size: 16px;
  font-weight: var(--font-weight-semibold);
  line-height: normal;
  color: var(--jogo-purple);
}

.product-card__tag {
  align-self: flex-start;
  margin-block: 4px;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  background-color: var(--jogo-lavender);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  line-height: normal;
  color: var(--jogo-purple);
}

.product-card__slot--empty {
  visibility: hidden;
}

.product-card__price {
  font-size: 15px;
  line-height: normal;
  color: var(--jogo-purple);
}

.product-card__status {
  margin-top: 4px;
  font-size: 11px;
  line-height: normal;
  color: #326b44;
}

.product-card__status--inactive {
  color: var(--jogo-muted);
}

.product-card__actions {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  gap: 5px;
  margin-top: auto;
  padding-top: var(--space-2);
}

.product-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 27px;
  height: 27px;
  padding: 0;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-purple);
  border-radius: 3px;
  cursor: pointer;
}

.product-card__action:hover {
  background-color: var(--jogo-surface);
}

.product-card__action:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .product-card {
    min-height: 298px;
    padding: 8px 9px 15px;
    border-radius: var(--radius-md);
  }

  .product-card__image {
    height: 97px;
    margin: 0 -1px;
  }

  .product-card__frame--back {
    top: 22px;
    left: 40px;
    width: 60px;
    height: 48px;
  }

  .product-card__frame--front {
    top: 32px;
    left: 54px;
    width: 57px;
    height: 48px;
  }

  .product-card__frame-inner {
    top: 7px;
    left: 7px;
    width: 43px;
    height: 34px;
  }

  .product-card__name {
    margin-top: 10px;
    font-size: 12px;
  }

  .product-card__meta {
    font-size: 11px;
    color: #6b6b6b;
  }

  .product-card__stock-alert {
    font-size: 11px;
  }

  .product-card__price {
    font-size: 12px;
  }

  .product-card__tag {
    font-size: 10px;
  }

  .product-card__actions {
    justify-content: center;
    gap: 4px;
  }
}
</style>
