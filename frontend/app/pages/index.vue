<script lang="ts" setup>
definePageMeta({
  name: "Inicio",
});

const featuredCategories = [
  {
    name: "Videojuegos",
    tagline: "Tu próxima aventura",
    image: "/images/landing/god-of-war-ragnarok.jpg",
    to: "/catalogo?categoria=videojuegos",
  },
  {
    name: "Legos",
    tagline: "Construye algo increíble",
    image: "/images/landing/lego-bugatti-chiron.jpg",
    to: "/catalogo?categoria=legos",
  },
  {
    name: "Trading Cards",
    tagline: "Completa tu colección",
    image: "/images/landing/pokemon-scarlet-violet.jpg",
    to: "/catalogo?categoria=trading-cards",
  },
];

// Tiles of categories that are inactive or were renamed are left out.
const { data: storeCategories } = useStoreCategories();
const categories = computed(() =>
  featuredCategories.filter((tile) =>
    storeCategories.value.some((category) => category.name === tile.name),
  ),
);

// Most bought products first; the most popular one is the hero.
const { data } = await useFetch<ApiPublicProduct[]>(
  "/api/v1/products/popular",
  {
    query: { limit: 4 },
  },
);

const featuredProducts = computed(() =>
  (data.value ?? []).map((api) => {
    const product = fromApiPublic(api);
    return {
      ...product,
      to: `/catalogo/${encodeURIComponent(product.codigo)}`,
      categoryLabel: product.category ?? "",
    };
  }),
);

const heroProduct = computed(() => featuredProducts.value[0]);
</script>

<template>
  <div class="home">
    <section class="hero">
      <div class="hero__inner">
        <div class="hero__message">
          <p class="hero__eyebrow">JOGO TRINQUETES</p>
          <h1 class="hero__title">Juega. Construye.<br />Colecciona.</h1>
          <p class="hero__lead">
            Videojuegos, Legos y Trading Cards.<br />
            Encuentra eso que hace única tu colección.
          </p>
          <NuxtLink to="/catalogo" class="btn btn--light">
            Explorar catálogo
          </NuxtLink>
          <p class="hero__note">Tres pasiones. Un mismo lugar.</p>
        </div>

        <article v-if="heroProduct" class="hero-card">
          <img
            v-if="heroProduct.images[0]"
            :src="heroProduct.images[0]"
            :alt="heroProduct.name"
          />
          <p class="hero-card__tag">
            DESTACADO
            <template v-if="heroProduct.categoryLabel">
              · {{ heroProduct.categoryLabel.toUpperCase() }}
            </template>
          </p>
          <h2 class="hero-card__name">{{ heroProduct.name }}</h2>
          <div class="hero-card__price-row">
            <span class="hero-card__price">
              {{ formatPrice(heroProduct.price) }}
            </span>
            <NuxtLink :to="heroProduct.to" class="hero-card__link">
              Ver producto →
            </NuxtLink>
          </div>
          <p class="hero-card__tax">IVA incluido</p>
        </article>
      </div>
    </section>

    <section class="section section--categories">
      <div class="section__inner">
        <h2 class="section__title">¿Qué te gusta coleccionar?</h2>
        <p class="section__subtitle">
          Elige tu categoría y descubre el catálogo.
        </p>
        <ul class="categories">
          <li v-for="category in categories" :key="category.name">
            <NuxtLink :to="category.to" class="category-card">
              <img :src="category.image" alt="" />
              <span class="category-card__text">
                <span class="category-card__name">{{ category.name }}</span>
                <span class="category-card__tagline">
                  {{ category.tagline }}
                </span>
                <span class="category-card__cta">Explorar →</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </div>
    </section>

    <section v-if="featuredProducts.length" class="section section--featured">
      <div class="section__inner">
        <h2 class="section__title">Para tu próxima colección</h2>
        <p class="section__subtitle">Un vistazo a lo que puedes encontrar.</p>
        <ul class="products">
          <li v-for="product in featuredProducts" :key="product.codigo">
            <NuxtLink :to="product.to" class="product-card">
              <img v-if="product.images[0]" :src="product.images[0]" alt="" />
              <span class="product-card__name">{{ product.name }}</span>
              <span class="product-card__price">
                {{ formatPrice(product.price) }}
              </span>
              <span class="product-card__stock">
                {{ product.stock > 0 ? "Disponible" : "Agotado" }}
              </span>
              <span class="product-card__tax">IVA incluido</span>
            </NuxtLink>
          </li>
        </ul>
        <NuxtLink to="/catalogo" class="btn btn--primary">
          Ver todo el catálogo
        </NuxtLink>
      </div>
    </section>

    <section class="about">
      <div class="about__inner">
        <h2 class="about__title">Compartimos tu pasión.</h2>
        <p class="about__text">
          Nos gustan las buenas historias, los retos de construcción y la
          emoción de encontrar esa carta especial.
        </p>
        <NuxtLink to="/sobre-nosotros" class="btn btn--primary btn--wide">
          Conoce Jogo Trinquetes
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  font-size: var(--font-size-md);
  line-height: 1.4;
}

/* ---------- Buttons ---------- */
.btn {
  display: block;
  width: 240px;
  padding: 12px;
  border-radius: var(--radius-md);
  font-weight: var(--font-weight-semibold);
  text-align: center;
  text-decoration: none;
}

.btn--wide {
  width: 270px;
}

.btn--light {
  background-color: var(--jogo-white);
  color: var(--jogo-purple);
}

.btn--primary {
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
}

.btn:hover {
  opacity: 0.9;
}

.btn:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/* ---------- Hero ---------- */
.hero {
  background-color: var(--jogo-ink-purple);
}

.hero__inner {
  display: flex;
  gap: 64px;
  align-items: center;
  max-width: 1440px;
  margin: 0 auto;
  padding: 64px 160px;
}

.hero__message {
  display: flex;
  flex: 0 0 560px;
  flex-direction: column;
  gap: 20px;
  align-items: flex-start;
  color: var(--jogo-footer-muted);
}

.hero__eyebrow {
  font-size: 13px;
  font-weight: var(--font-weight-semibold);
}

.hero__title {
  color: var(--jogo-white);
  font-size: 60px;
  font-weight: var(--font-weight-bold);
  letter-spacing: -1.2px;
  line-height: 1.1;
}

.hero__lead {
  max-width: 530px;
  font-size: var(--font-size-lg);
}

.hero__note {
  font-size: 13px;
}

.hero-card {
  display: flex;
  flex: 0 0 496px;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
  border-radius: 24px;
  background-color: var(--jogo-white);
}

.hero-card img {
  width: 100%;
  height: 254px;
  object-fit: contain;
}

.hero-card__tag {
  color: var(--jogo-purple);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.hero-card__name {
  color: var(--jogo-text);
  font-size: 22px;
  font-weight: var(--font-weight-semibold);
}

.hero-card__price-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
  color: var(--jogo-purple);
}

.hero-card__price {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
}

.hero-card__link {
  color: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.hero-card__link:hover {
  text-decoration: underline;
}

.hero-card__tax {
  color: var(--jogo-muted);
  font-size: var(--font-size-xs);
}

/* ---------- Generic sections ---------- */
.section {
  background-color: var(--jogo-white);
}

.section__inner {
  display: flex;
  flex-direction: column;
  gap: 24px;
  align-items: flex-start;
  max-width: 1440px;
  margin: 0 auto;
  padding: 64px 160px;
}

.section--featured .section__inner {
  padding-top: 0;
}

.section__title {
  color: var(--jogo-text);
  font-size: 34px;
  font-weight: var(--font-weight-bold);
}

.section__subtitle {
  color: var(--jogo-muted);
}

/* ---------- Categories ---------- */
.categories {
  display: flex;
  gap: 24px;
  width: 100%;
}

.categories li {
  flex: 1;
}

.category-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  padding: 20px;
  border-radius: 16px;
  background-color: var(--jogo-surface);
  color: inherit;
  text-decoration: none;
}

.category-card img {
  width: 100%;
  height: 160px;
  object-fit: contain;
}

.category-card__text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.category-card__name {
  color: var(--jogo-text);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
}

.category-card__tagline {
  color: var(--jogo-muted);
  font-size: var(--font-size-sm);
}

.category-card__cta {
  color: var(--jogo-purple);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.category-card:hover .category-card__cta {
  text-decoration: underline;
}

.category-card:focus-visible,
.product-card:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/* ---------- Featured products ---------- */
.products {
  display: flex;
  gap: 18px;
  width: 100%;
}

.products li {
  flex: 1;
}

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

.product-card img {
  width: 100%;
  height: 147px;
  margin: 0 -2px 8px;
  border-radius: 5px;
  object-fit: contain;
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
  margin-top: 8px;
  color: #636363;
  font-size: 13px;
}

.product-card__tax {
  margin-top: 8px;
  color: var(--jogo-muted);
  font-size: 11px;
}

/* ---------- About ---------- */
.about {
  background-color: var(--jogo-lavender);
}

.about__inner {
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-items: flex-start;
  max-width: 1440px;
  margin: 0 auto;
  padding: 48px 160px;
}

.about__title {
  color: var(--jogo-purple);
  font-size: 36px;
  font-weight: var(--font-weight-bold);
}

.about__text {
  max-width: 820px;
  color: var(--jogo-text);
  font-size: 17px;
}
</style>
