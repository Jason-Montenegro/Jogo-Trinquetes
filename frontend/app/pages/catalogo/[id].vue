<script lang="ts" setup>
const route = useRoute();
const id = computed(() => String(route.params.id));

const { data, error } = await useFetch<ApiPublicProduct>(
  () => `/api/v1/products/${encodeURIComponent(id.value)}`,
);

const product = computed(() => (data.value ? fromApiPublic(data.value) : null));
const category = computed(() => product.value?.category ?? null);

if (error.value && import.meta.server)
  setResponseStatus(useRequestEvent()!, 404);
useHead({ title: () => product.value?.name ?? "Producto" });

// 37.416,40 style, as in the design
const price = computed(() => {
  const [whole = "0", cents = "00"] = (product.value?.price ?? 0)
    .toFixed(2)
    .split(".");
  return `₡${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${cents}`;
});

const stockLabel = computed(() => {
  const stock = product.value?.stock ?? 0;
  if (stock <= 0) return "Agotado";
  return `Disponible · ${stock} ${stock === 1 ? "unidad" : "unidades"}`;
});

const selectedImage = ref(0);
watch(id, () => {
  selectedImage.value = 0;
});
const images = computed(() => product.value?.images ?? []);

// add to cart: only logged-in for now
const { currentUser } = useCurrentUser();
const { cart, addItem, updateQuantity, removeItem } = useCart();
const isClient = computed(() => currentUser.value?.role === "client");

// units already in cart
const units = computed(
  () =>
    cart.value.items.find((item) => item.internalCode === product.value?.codigo)
      ?.quantity ?? 0,
);
const changing = ref(false);
const cartMessage = ref("");
const cartMessageIsError = ref(false);

// null means no limit: products sold back to back can be bought in any amount.
// Otherwise the limit is the units on hand.
const maxQuantity = computed<number | null>(() => {
  const current = product.value;
  if (!current || current.allowsBackToBack) return null;
  return current.stock;
});
const canBuy = computed(
  () =>
    product.value !== null &&
    (product.value.allowsBackToBack || product.value.stock > 0),
);

watch(id, () => {
  cartMessage.value = "";
});

const canIncrease = computed(
  () => maxQuantity.value === null || units.value < maxQuantity.value,
);

async function changeUnits(action: () => Promise<unknown>) {
  if (changing.value) return;
  changing.value = true;
  cartMessage.value = "";
  cartMessageIsError.value = false;
  try {
    await action();
  } catch (failure) {
    cartMessage.value = cartErrorMessage(failure);
    cartMessageIsError.value = true;
  } finally {
    changing.value = false;
  }
}

const code = () => product.value!.codigo;
const decreaseUnits = () =>
  changeUnits(() => updateQuantity(code(), units.value - 1));
const increaseUnits = () =>
  changeUnits(() =>
    units.value === 0
      ? addItem(code(), 1)
      : updateQuantity(code(), units.value + 1),
  );
const removeUnits = () => changeUnits(() => removeItem(code()));
</script>

<template>
  <div class="detail">
    <NuxtLink to="/catalogo" class="detail__back"
      >← Volver al catálogo</NuxtLink
    >

    <div v-if="!product" class="detail__not-found">
      <h1>No encontramos este producto</h1>
      <p>Puede que ya no esté disponible.</p>
    </div>

    <template v-else>
      <p class="detail__breadcrumb">
        <NuxtLink to="/catalogo">Catálogo</NuxtLink>
        <template v-if="category">
          /
          <NuxtLink :to="catalogCategoryRoute(category)">
            {{ category }}
          </NuxtLink>
        </template>
      </p>

      <section class="detail__product">
        <div class="gallery">
          <div class="gallery__image">
            <img
              v-if="images[selectedImage]"
              :src="images[selectedImage]"
              :alt="product.name"
            />
          </div>
          <template v-if="images.length > 1">
            <ul class="gallery__thumbs">
              <li v-for="(src, index) in images" :key="src">
                <button
                  type="button"
                  class="gallery__thumb"
                  :class="{ 'gallery__thumb--active': index === selectedImage }"
                  :aria-label="`Ver imagen ${index + 1}`"
                  :aria-current="index === selectedImage"
                  @click="selectedImage = index"
                >
                  <img :src="src" alt="" />
                </button>
              </li>
            </ul>
            <p class="gallery__counter">
              {{ selectedImage + 1 }} / {{ images.length }}
            </p>
          </template>
        </div>

        <div class="info">
          <h1 class="info__name">{{ product.name }}</h1>
          <p class="info__price">{{ price }}</p>
          <p class="info__tax">IVA del 13 % incluido</p>
          <p class="info__stock">{{ stockLabel }}</p>
          <p v-if="product.allowsBackToBack" class="info__tag">
            Disponible a contrapedido
          </p>
          <NuxtLink
            v-if="category"
            :to="catalogCategoryRoute(category)"
            class="info__category"
          >
            Categoría: {{ category }}
          </NuxtLink>
          <p class="info__description">{{ product.description }}</p>
          <div v-if="isClient && canBuy" class="buy">
            <div class="stepper">
              <button
                type="button"
                class="qty-button"
                :aria-label="`Quitar una unidad de ${product.name}`"
                :disabled="changing || units <= 1"
                @click="decreaseUnits"
              >
                -
              </button>
              <span class="stepper__quantity" aria-live="polite">
                {{ units }}
              </span>
              <button
                type="button"
                class="qty-button"
                :aria-label="`Agregar una unidad de ${product.name}`"
                :disabled="changing || !canIncrease"
                @click="increaseUnits"
              >
                +
              </button>
              <button
                type="button"
                class="trash-button"
                :aria-label="`Quitar ${product.name} del carrito`"
                :disabled="changing || units === 0"
                @click="removeUnits"
              >
                <i class="fa-regular fa-trash-can" aria-hidden="true" />
              </button>
            </div>

            <NuxtLink to="/carrito" class="buy__view">Ver carrito</NuxtLink>

            <p
              v-if="cartMessage"
              class="buy__message"
              :class="{ 'buy__message--error': cartMessageIsError }"
              role="status"
            >
              {{ cartMessage }}
            </p>
          </div>
          <p v-else-if="!currentUser && canBuy" class="buy__login">
            <NuxtLink to="/login">Inicia sesión</NuxtLink> para agregar este
            producto al carrito.
          </p>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: min(100% - 2 * 160px, 1120px);
  margin: 0 auto;
  padding: 40px 0 48px;
  line-height: 1.4;
}

.detail__back {
  align-self: flex-start;
  font-size: 14px;
  color: var(--jogo-purple);
  text-decoration: none;
}

.detail__back:hover,
.detail__breadcrumb a:hover {
  text-decoration: underline;
}

.detail__breadcrumb {
  font-size: 13px;
  color: var(--jogo-muted);
}

.detail__breadcrumb a {
  color: inherit;
  text-decoration: none;
}

.detail__not-found {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--jogo-muted);
}

.detail__not-found h1 {
  font-size: 28px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-text);
}

a:focus-visible,
button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.detail__product {
  display: flex;
  gap: 32px;
  align-items: flex-start;
}

/* Gallery */
.gallery {
  display: flex;
  flex: 0 0 520px;
  flex-direction: column;
  gap: 16px;
  max-width: 100%;
}

.gallery__image {
  height: 400px;
}

.gallery__image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.gallery__thumbs {
  display: flex;
  gap: 12px;
  list-style: none;
}

.gallery__thumb {
  display: block;
  width: 104px;
  padding: 6px;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-md);
  cursor: pointer;
}

.gallery__thumb--active {
  padding: 5px;
  border: 2px solid var(--jogo-purple);
}

.gallery__thumb img {
  display: block;
  width: 100%;
  height: 80px;
  object-fit: contain;
}

.gallery__counter {
  font-size: 13px;
  text-align: center;
  color: var(--jogo-muted);
}

/* Info */
.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
}

.info__name {
  font-size: 36px;
  font-weight: var(--font-weight-regular, 400);
  line-height: normal;
  color: var(--jogo-text);
}

.info__price {
  font-size: 30px;
  line-height: normal;
  color: var(--jogo-purple);
}

.info__tax {
  font-size: 14px;
  color: var(--jogo-muted);
}

.info__stock,
.info__description {
  color: var(--jogo-text);
}

.info__tag {
  align-self: flex-start;
  margin-top: -8px;
  padding: 4px 12px;
  border-radius: var(--radius-full);
  background-color: var(--jogo-lavender);
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
  color: var(--jogo-purple);
}

.info__category {
  font-size: 15px;
  color: var(--jogo-muted);
  text-decoration: none;
}

.info__category:hover {
  text-decoration: underline;
}

.buy {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.buy__view {
  flex: 1;
  color: var(--jogo-purple);
  font-weight: var(--font-weight-semibold);
  text-align: center;
  text-decoration: none;
}

.buy__view:hover {
  text-decoration: underline;
}

.buy__message {
  padding: 12px 14px;
  border-radius: 6px;
  background-color: var(--jogo-surface);
  color: var(--jogo-purple);
  font-size: 14px;
}

.buy__message--error {
  background-color: var(--color-danger-subtle);
  color: var(--color-danger);
}

.stepper {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stepper__quantity {
  min-width: 24px;
  text-align: center;
  color: var(--jogo-purple);
  font-size: 16px;
}

.qty-button,
.trash-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: none;
  color: var(--jogo-purple);
  font-size: 18px;
  cursor: pointer;
}

.trash-button {
  border-color: var(--jogo-border);
  background-color: var(--jogo-white);
}

.qty-button:disabled,
.trash-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.qty-button:focus-visible,
.trash-button:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.buy__login {
  font-size: 14px;
  color: var(--jogo-muted);
}

.buy__login a {
  color: var(--jogo-purple);
  font-weight: var(--font-weight-semibold);
}

@media (max-width: 768px) {
  .detail {
    width: auto;
    margin-inline: 18px;
    padding: 24px 0 32px;
  }

  .detail__product {
    flex-direction: column;
    gap: 32px;
    align-self: stretch;
  }

  .gallery {
    flex-basis: auto;
    align-self: stretch;
  }

  .gallery__image {
    height: 300px;
  }

  .gallery__thumb {
    width: 92px;
  }

  .gallery__thumb img {
    height: 68px;
  }

  .info {
    align-self: stretch;
  }

  .info__name {
    font-size: 29px;
  }
}
</style>
