<script lang="ts" setup>
const props = withDefaults(
  defineProps<{
    name: string;
    price: string;
    to: string;
    image?: string;
    available?: boolean;
    allowsBackToBack?: boolean;
  }>(),
  { image: undefined, available: true, allowsBackToBack: false },
);

// Broken image links fall back to the placeholder below
const imageEl = ref<HTMLImageElement | null>(null);
const imageFailed = ref(false);

watch(
  () => props.image,
  () => {
    imageFailed.value = false;
  },
);

// With SSR the image can fail before @error is attached on hydration
onMounted(() => {
  const img = imageEl.value;
  if (img?.complete && img.naturalWidth === 0) {
    imageFailed.value = true;
  }
});
</script>

<template>
  <NuxtLink :to="to" class="product-card">
    <img
      v-if="image && !imageFailed"
      ref="imageEl"
      :src="image"
      alt=""
      @error="imageFailed = true"
    />
    <span v-else class="product-card__placeholder" aria-hidden="true">
      <span class="product-card__frame product-card__frame--back"></span>
      <span class="product-card__frame product-card__frame--front">
        <span class="product-card__frame-inner"></span>
      </span>
    </span>
    <span class="product-card__name">{{ name }}</span>
    <span class="product-card__price">{{ price }}</span>
    <span class="product-card__stock">
      {{ available ? "Disponible" : "Agotado" }}
      <span v-if="allowsBackToBack" class="product-card__tag">
        Contrapedido
      </span>
    </span>
    <span class="product-card__tax">IVA incluido</span>
  </NuxtLink>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 305px;
  padding: 13px 15px 15px;
  border: 1px solid #d9d9d9;
  border-radius: 9px;
  background-color: var(--jogo-white);
  color: inherit;
  text-decoration: none;
}

.product-card:hover {
  border-color: var(--jogo-purple);
}

.product-card:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.product-card img,
.product-card__placeholder {
  width: calc(100% + 4px);
  height: 147px;
  margin: 0 -2px 8px;
  border-radius: 5px;
}

.product-card img {
  object-fit: contain;
}

.product-card__placeholder {
  position: relative;
  background-color: var(--jogo-surface);
}

.product-card__frame {
  position: absolute;
  border-radius: 2px;
}

.product-card__frame--back {
  top: calc(50% - 42px);
  left: calc(50% - 59px);
  width: 94px;
  height: 66px;
  background-color: #d6d6d6;
}

.product-card__frame--front {
  top: calc(50% - 27px);
  left: calc(50% - 41px);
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
  border-radius: 1px;
  background-color: #f7f7f7;
}

.product-card__name {
  min-height: 45px;
  color: #212121;
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
}

.product-card__price {
  margin-top: 6px;
  color: var(--jogo-purple);
  font-size: 15px;
}

.product-card__stock {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  color: #636363;
  font-size: 13px;
}

.product-card__tag {
  padding: 2px 8px;
  border-radius: var(--radius-full);
  background-color: var(--jogo-lavender);
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  line-height: normal;
  color: var(--jogo-purple);
}

.product-card__tax {
  margin-top: 8px;
  color: var(--jogo-muted);
  font-size: 11px;
}

/* Compact card for phones, as in the mobile catalog design */
@media (max-width: 768px) {
  .product-card {
    min-height: 260px;
    padding: 8px;
    border-radius: var(--radius-md);
  }

  .product-card img,
  .product-card__placeholder {
    width: 100%;
    height: 97px;
    margin: 0 0 10px;
  }

  .product-card__name,
  .product-card__price {
    font-size: 12px;
  }

  .product-card__price {
    margin-top: 8px;
  }

  .product-card__stock,
  .product-card__tax {
    font-size: 11px;
  }

  .product-card__tag {
    font-size: 10px;
  }
}
</style>
