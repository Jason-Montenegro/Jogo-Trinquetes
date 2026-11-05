<script lang="ts" setup>
// Confirmation card of the deactivate and delete pages; the slot explains
// what happens to the products.
defineProps<{
  name: string;
  confirmLabel: string;
  pending?: boolean;
}>();

defineEmits<{
  confirm: [];
}>();
</script>

<template>
  <AdminCategoriesPanel narrow>
    <h3 class="category-confirm__name">{{ name }}</h3>
    <p class="category-confirm__description"><slot /></p>
    <AdminCategoriesActions>
      <AdminButton :disabled="pending" @click="$emit('confirm')">
        {{ confirmLabel }}
      </AdminButton>
      <AdminButton to="/admin/categories" variant="light">Cancelar</AdminButton>
    </AdminCategoriesActions>
  </AdminCategoriesPanel>
</template>

<style scoped>
.category-confirm__name {
  font-size: 23px;
  font-weight: var(--font-weight-bold);
  line-height: 1.4;
  color: var(--jogo-text);
  overflow-wrap: anywhere;
}

.category-confirm__description {
  line-height: 1.4;
  color: var(--jogo-text);
}
</style>
