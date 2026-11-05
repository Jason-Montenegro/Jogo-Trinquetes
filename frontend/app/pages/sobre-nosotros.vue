<script lang="ts" setup>
definePageMeta({
  name: "Sobre nosotros",
});

useHead({
  title: "Sobre nosotros · Jogo Trinquetes",
});

const featuredCategories = [
  {
    name: "Videojuegos",
    image: "/images/landing/god-of-war-ragnarok.jpg",
    to: "/catalogo?categoria=videojuegos",
  },
  {
    name: "Legos",
    image: "/images/landing/lego-bugatti-chiron.jpg",
    to: "/catalogo?categoria=legos",
  },
  {
    name: "Trading Cards",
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
</script>

<template>
  <div class="about-page">
    <div class="about-page__inner">
      <h1 class="about-page__title">Sobre nosotros</h1>

      <section class="intro" aria-labelledby="intro-title">
        <img
          class="intro__image"
          src="/images/general/logo-jogo-trinquetes.png"
          alt="Logo de Jogo Trinquetes"
        />
        <div class="intro__text">
          <h2 id="intro-title" class="intro__title">Jogo Trinquetes</h2>
          <p class="intro__description">
            Un espacio para quienes disfrutan jugar, construir y coleccionar.
            Encuentra videojuegos, Legos y Trading Cards en un solo lugar.
          </p>
          <NuxtLink to="/catalogo" class="intro__cta">
            Explorar catálogo
          </NuxtLink>
        </div>
      </section>

      <h2 id="categories-title" class="about-page__subtitle">
        Encuentra tu próximo favorito
      </h2>
      <ul class="categories" aria-labelledby="categories-title">
        <li v-for="category in categories" :key="category.name">
          <NuxtLink :to="category.to" class="category">
            <img class="category__image" :src="category.image" alt="" />
            <span class="category__name">{{ category.name }}</span>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.about-page {
  background-color: var(--jogo-white);
  color: var(--jogo-text);
}

.about-page__inner {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1440px;
  margin: 0 auto;
  padding: 40px 160px 48px;
}

.about-page__title {
  font-size: 44px;
  font-weight: var(--font-weight-regular);
}

.about-page__subtitle {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-regular);
}

/*  Intro  */
.intro {
  display: flex;
  gap: 36px;
  align-items: flex-start;
}

.intro__image {
  flex: 0 0 460px;
  width: 460px;
  height: 340px;
  object-fit: contain;
}

.intro__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 20px;
  align-items: flex-start;
}

.intro__title {
  color: var(--jogo-purple);
  font-size: 40px;
  font-weight: var(--font-weight-regular);
}

.intro__description {
  font-size: var(--font-size-lg);
}

.intro__cta {
  display: block;
  width: 240px;
  padding: 14px 16px;
  border-radius: 6px;
  background-color: var(--jogo-purple);
  color: var(--jogo-white);
  font-size: var(--font-size-sm);
  text-decoration: none;
}

.intro__cta:hover {
  opacity: 0.9;
}

.intro__cta:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/*  Categories  */
.categories {
  display: flex;
  gap: 24px;
}

.categories li {
  flex: 1;
}

.category {
  display: flex;
  flex-direction: column;
  gap: 20px;
  color: var(--jogo-purple);
  text-decoration: none;
}

.category__image {
  width: 100%;
  height: 220px;
  object-fit: contain;
}

.category__name {
  font-size: var(--font-size-2xl);
}

.category:hover .category__name {
  text-decoration: underline;
}

.category:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
