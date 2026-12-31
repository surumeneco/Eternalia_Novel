<script setup lang="ts">
defineProps<{ value?: 'public' | 'private' | 'unpublished' | 'readable' | 'restricted' }>();
</script>

<template>
  <span class="publication-status" :data-state="value"><slot /></span>
</template>

<style scoped>
.publication-status { overflow-wrap:anywhere; }
[data-state="public"] { color:var(--color-text-public); }
[data-state="private"] { color:var(--color-text-private); }
[data-state="unpublished"] { color:var(--color-text-unpublished); }
[data-state="readable"] { color:var(--color-text-readable); }
[data-state="restricted"] { color:var(--color-text-restricted); }
</style>
