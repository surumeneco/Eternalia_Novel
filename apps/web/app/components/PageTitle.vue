<script setup lang="ts">
const props = defineProps<{ title: string }>();
useHead({ title: computed(() => props.title.trim() && props.title !== 'Eternalia' ? props.title + ' — Eternalia' : 'Eternalia') });
</script>

<template>
  <header class="page-title">
    <div v-if="$slots.tools" class="title-copy"><h1>{{ title }}</h1><slot name="tools" /></div>
    <h1 v-else>{{ title }}</h1>
    <slot name="actions" />
  </header>
</template>

<style scoped>
.page-title { display:flex; align-items:center; gap:var(--space-card-gap); margin-bottom:1rem; min-width:0; }
.page-title > h1 { flex:1; }
.title-copy { display:flex; min-width:0; align-items:center; flex-wrap:wrap; flex:1; gap:var(--space-action-gap); }
.page-title h1 { min-width:0; margin:0; overflow-wrap:anywhere; }
</style>
