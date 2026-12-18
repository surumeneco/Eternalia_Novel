<script setup lang="ts">
const route = useRoute();
</script>
<template>
  <AdminPublicationPage :key="String(route.params.id)" :series-id="String(route.params.id)" />
</template>
