<script setup lang="ts">
const route=useRoute();
const seriesId=computed(()=>String(route.params.id));
</script>
<template><AdminMasterCatalog :key="seriesId" type="tags" :series-id="seriesId" /></template>
