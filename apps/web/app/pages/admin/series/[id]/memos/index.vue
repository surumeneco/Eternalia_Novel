<script setup lang="ts">
const route=useRoute();
const seriesId=computed(()=>String(route.params.id));
</script>
<template><AuthorMemoEditor :key="seriesId" :series-id="seriesId" /></template>
