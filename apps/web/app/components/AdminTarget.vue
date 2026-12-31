<script setup lang="ts">
defineProps<{ path: readonly string[]; text: string }>();
</script>
<template>
  <span class="admin-target"><template v-for="(part,index) in path" :key="index">{{ part }}<i class="bi bi-chevron-right" aria-hidden="true" /><span class="visually-hidden"> › </span></template>{{ text }}</span>
</template>
<style scoped>
.admin-target { overflow-wrap:anywhere; }
.bi-chevron-right { margin-inline:var(--space-action-gap); }
</style>
