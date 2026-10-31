<script lang="ts" setup>
const props = defineProps<{
  id: string;
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const titleId = useId();
const categoriesId = useId();
const closeButton = ref<HTMLButtonElement | null>(null);
const accountLinks = useAccountLinks();
const { data: categories } = useStoreCategories();

watch(
  () => props.open,
  async (isOpen) => {
    // Keep the page behind the menu from scrolling while it is open
    document.body.style.overflow = isOpen ? "hidden" : "";
    if (isOpen) {
      await nextTick();
      closeButton.value?.focus();
    }
  },
);

onBeforeUnmount(() => {
  document.body.style.overflow = "";
});

function close() {
  emit("close");
}
</script>

<template>
  <Transition name="mobile-menu">
    <div v-if="open" class="mobile-menu" @keydown.esc="close">
      <div class="mobile-menu__overlay" @click="close" />
      <div
        :id="id"
        class="mobile-menu__panel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <div class="mobile-menu__header">
          <NuxtLink to="/" @click="close">
            <img
              class="mobile-menu__logo"
              src="/images/general/logo-jogo-trinquetes.png"
              alt="Jogo Trinquetes"
            />
          </NuxtLink>
          <button
            ref="closeButton"
            type="button"
            class="mobile-menu__close-button"
            aria-label="Cerrar menú"
            @click="close"
          >
            <i class="fa-solid fa-xmark" />
          </button>
        </div>

        <p :id="titleId" class="mobile-menu__title">Explora la tienda</p>

        <nav aria-label="Navegación principal">
          <ul class="mobile-menu__list">
            <li
              v-for="link in [...storeLinks, ...accountLinks]"
              :key="link.href"
            >
              <NuxtLink
                class="mobile-menu__link"
                :to="link.href"
                @click="close"
              >
                {{ link.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <hr class="mobile-menu__separator" />

        <nav :aria-labelledby="categoriesId">
          <p :id="categoriesId" class="mobile-menu__subtitle">Categorías</p>
          <ul class="mobile-menu__list">
            <li v-for="category in categories" :key="category.slug">
              <NuxtLink
                class="mobile-menu__category-link"
                :to="catalogCategoryRoute(category.name)"
                @click="close"
              >
                {{ category.name }}
              </NuxtLink>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.mobile-menu {
  position: fixed;
  inset: 0;
  z-index: 100;
}

.mobile-menu__overlay {
  position: absolute;
  inset: 0;
  background-color: var(--jogo-overlay);
}

.mobile-menu__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: min(326px, 100% - var(--space-8));
  height: 100%;
  padding: var(--space-5);
  overflow-y: auto;
  background-color: var(--jogo-white);
}

.mobile-menu__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-5);
}

.mobile-menu__logo {
  display: block;
  width: 90px;
  height: 74px;
  object-fit: contain;
}

.mobile-menu__close-button {
  padding: var(--space-1);
  border: 0;
  background: none;
  color: var(--jogo-purple);
  font-size: var(--font-size-2xl);
  line-height: 1;
  cursor: pointer;
}

.mobile-menu__title {
  color: var(--jogo-text);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
}

.mobile-menu__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.mobile-menu__link {
  display: block;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  color: var(--jogo-purple);
  font-size: 17px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  text-decoration: none;
  transition: background-color 0.2s ease;
}

.mobile-menu__link:hover,
.mobile-menu__link.router-link-exact-active {
  background-color: var(--jogo-lavender);
}

.mobile-menu__separator {
  border: 0;
  border-top: 1px solid var(--jogo-border);
}

.mobile-menu__subtitle {
  margin-bottom: var(--space-5);
  color: var(--jogo-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  line-height: 1.4;
}

.mobile-menu__category-link {
  color: var(--jogo-text);
  line-height: 1.4;
  text-decoration: none;
}

.mobile-menu__category-link:hover {
  color: var(--jogo-purple);
}

.mobile-menu-enter-active,
.mobile-menu-leave-active,
.mobile-menu-enter-active .mobile-menu__panel,
.mobile-menu-leave-active .mobile-menu__panel {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.mobile-menu-enter-from,
.mobile-menu-leave-to {
  opacity: 0;
}

.mobile-menu-enter-from .mobile-menu__panel,
.mobile-menu-leave-to .mobile-menu__panel {
  transform: translateX(-100%);
}
</style>
