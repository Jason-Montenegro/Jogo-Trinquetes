<script lang="ts" setup>
import type { AdminCategory } from "~/data/adminCategories";

const props = defineProps<{
  category: AdminCategory;
}>();

defineEmits<{
  reactivate: [];
}>();

const status = computed(() => {
  if (props.category.protected) return "Activa · protegida";
  return props.category.active ? "Activa" : "Inactiva";
});
</script>

<template>
  <article class="category-card">
    <h3 class="category-card__name">{{ category.name }}</h3>
    <dl class="category-card__percentages">
      <div class="category-card__percentage">
        <dt>Importación</dt>
        <dd>{{ category.importPercent }} %</dd>
      </div>
      <div class="category-card__percentage">
        <dt>Ganancia</dt>
        <dd>{{ category.profitPercent }} %</dd>
      </div>
    </dl>
    <p class="category-card__status">{{ status }}</p>
    <div class="category-card__actions">
      <NuxtLink
        :to="adminCategoryPath(category.name)"
        class="category-card__action"
        :aria-label="`Ver ${category.name}`"
      >
        <img src="/images/admin/icons/eye.svg" alt="" width="20" height="20" />
      </NuxtLink>
      <NuxtLink
        :to="adminCategoryPath(category.name, 'edit')"
        class="category-card__action"
        :aria-label="`Editar ${category.name}`"
      >
        <img
          src="/images/admin/icons/pencil.svg"
          alt=""
          width="20"
          height="20"
        />
      </NuxtLink>
      <!-- "Sin categoría" is protected: no deactivate or delete. -->
      <template v-if="!category.protected">
        <NuxtLink
          v-if="category.active"
          :to="adminCategoryPath(category.name, 'deactivate')"
          class="category-card__action"
          :aria-label="`Desactivar ${category.name}`"
        >
          <img
            src="/images/admin/icons/power.svg"
            alt=""
            width="20"
            height="20"
          />
        </NuxtLink>
        <button
          v-else
          type="button"
          class="category-card__action"
          :aria-label="`Reactivar ${category.name}`"
          @click="$emit('reactivate')"
        >
          <img
            src="/images/admin/icons/power.svg"
            alt=""
            width="20"
            height="20"
          />
        </button>
        <NuxtLink
          :to="adminCategoryPath(category.name, 'delete')"
          class="category-card__action"
          :aria-label="`Eliminar ${category.name}`"
        >
          <img
            src="/images/admin/icons/trash.svg"
            alt=""
            width="20"
            height="20"
          />
        </NuxtLink>
      </template>
    </div>
  </article>
</template>

<style scoped>
.category-card {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-5);
  padding: var(--space-5);
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: var(--radius-lg);
}

.category-card__name {
  width: 240px;
  font-size: 18px;
  font-weight: var(--font-weight-semibold);
  line-height: 1.45;
  color: var(--jogo-text);
  overflow-wrap: anywhere;
}

.category-card__percentages {
  display: flex;
  gap: var(--space-5);
}

.category-card__percentage {
  width: 150px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--jogo-text);
}

.category-card__status {
  width: 180px;
  font-size: 14px;
  font-weight: var(--font-weight-medium);
  line-height: 1.4;
  color: var(--jogo-purple);
}

.category-card__actions {
  display: flex;
  gap: var(--space-2);
}

.category-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  background-color: var(--jogo-white);
  border: 1px solid var(--jogo-border);
  border-radius: 6px;
  cursor: pointer;
}

.category-card__action:hover {
  background-color: var(--jogo-surface);
}

.category-card__action:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .category-card {
    flex-direction: column;
    gap: 20px;
  }

  .category-card__name {
    width: auto;
    font-size: var(--font-size-xl);
    line-height: 1.4;
  }

  /* One line: "Importación: 20 %   ·   Ganancia: 20 %" */
  .category-card__percentages {
    flex-wrap: wrap;
    gap: 0;
  }

  .category-card__percentage {
    display: flex;
    width: auto;
  }

  .category-card__percentage dt::after {
    content: ":\00a0";
  }

  .category-card__percentage + .category-card__percentage::before {
    content: "·";
    margin: 0 0.85em;
  }

  .category-card__status {
    width: auto;
  }
}
</style>
