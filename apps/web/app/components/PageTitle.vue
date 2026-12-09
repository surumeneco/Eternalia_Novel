<script setup lang="ts">
const props = defineProps<{ title: string }>();
useHead({ title: computed(() => props.title.trim() && props.title !== 'Eternalia' ? props.title + ' — Eternalia' : 'Eternalia') });
</script>

<template>
  <header class="page-title">
    <h1>{{ title }}</h1>
    <slot name="actions" />
  </header>
</template>

<style scoped>
.page-title { display:flex; align-items:center; flex-wrap:wrap; gap:var(--space-card-gap); margin-bottom:1rem; min-width:0; }
.page-title h1 { flex:1 1 12rem; min-width:0; margin:0; overflow-wrap:anywhere; }
</style>
