<script lang="ts" setup>
const { data: categories } = useStoreCategories();
</script>

<template>
  <footer class="public-footer">
    <div class="public-footer__inner">
      <div class="public-footer__columns">
        <div class="public-footer__brand">
          <div class="public-footer__brand-name">
            <span class="public-footer__logo">
              <img
                src="/images/general/logo-jogo-trinquetes.png"
                alt="Jogo Trinquetes"
              />
            </span>
            <span>Jogo<br />Trinquetes</span>
          </div>
          <p>
            Un lugar para jugar, construir<br />
            y seguir coleccionando.
          </p>
        </div>

        <div class="public-footer__nav">
          <nav aria-labelledby="footer-explorar">
            <h2 id="footer-explorar">Explorar</h2>
            <ul>
              <li v-for="link in storeLinks" :key="link.href">
                <NuxtLink :to="link.href">{{ link.label }}</NuxtLink>
              </li>
            </ul>
          </nav>
          <nav aria-labelledby="footer-categorias">
            <h2 id="footer-categorias">Categorías</h2>
            <ul>
              <li v-for="category in categories" :key="category.slug">
                <NuxtLink :to="catalogCategoryRoute(category.name)">
                  {{ category.name }}
                </NuxtLink>
              </li>
            </ul>
          </nav>
        </div>

        <div class="public-footer__contact">
          <h2>Hablemos</h2>
          <ul>
            <li>+506 0000-0000</li>
            <li>@jogotrinquetes.demo</li>
            <li class="public-footer__email">
              contacto@jogotrinquetes.example
            </li>
          </ul>
        </div>
      </div>

      <hr />
      <p class="public-footer__legal">
        © 2026 Jogo Trinquetes. Hecho para fans.
      </p>
    </div>
  </footer>
</template>

<style scoped>
.public-footer {
  background-color: var(--jogo-ink-purple);
  color: var(--jogo-footer-muted);
  font-size: 15px;
}

.public-footer__inner {
  display: flex;
  flex-direction: column;
  gap: 32px;
  width: min(100% - 2 * var(--space-5), 1120px);
  margin: 0 auto;
  padding: 48px 0 32px;
}

.public-footer__columns {
  display: flex;
  gap: 48px;
  align-items: flex-start;
}

.public-footer__brand {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 336px;
}

.public-footer__brand-name {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--jogo-white);
  font-size: 23px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
}

.public-footer__logo {
  display: flex;
  padding: 8px;
  border-radius: var(--radius-lg);
  background-color: var(--jogo-white);
}

.public-footer__logo img {
  display: block;
  width: 64px;
  height: 60px;
  object-fit: contain;
}

.public-footer__brand p {
  line-height: 1.4;
}

.public-footer__nav {
  display: flex;
  gap: 32px;
  width: 352px;
}

.public-footer__nav nav {
  width: 160px;
}

.public-footer h2 {
  margin-bottom: 12px;
  color: var(--jogo-white);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
}

.public-footer ul {
  display: flex;
  flex-direction: column;
  gap: 12px;
  line-height: 1.4;
}

.public-footer a {
  color: inherit;
  text-decoration: none;
}

.public-footer a:hover {
  color: var(--jogo-white);
  text-decoration: underline;
}

.public-footer__contact {
  width: 288px;
}

.public-footer__email {
  font-size: var(--font-size-sm);
}

.public-footer hr {
  border: 0;
  border-top: 1px solid var(--jogo-footer-muted);
}

.public-footer__legal {
  font-size: 13px;
  line-height: 1.4;
}

@media (max-width: 768px) {
  .public-footer__columns {
    flex-direction: column;
    gap: 32px;
  }

  .public-footer__brand,
  .public-footer__contact {
    width: 100%;
  }

  .public-footer__nav {
    gap: var(--space-5);
    width: 100%;
  }

  .public-footer__nav nav {
    flex: 1;
    width: auto;
  }
}
</style>
