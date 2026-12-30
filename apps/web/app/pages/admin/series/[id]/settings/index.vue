<script setup lang="ts">
const route=useRoute();
const { t }=useUiLocale();
</script>
<template>
  <AdminNodeGrid :series-id="String(route.params.id)" kind="category" :title="t('studioKindCategory')" />
</template>
