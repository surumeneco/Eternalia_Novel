<script setup lang="ts">
const {includePrivate}=useReaderScope();
const route=useRoute();
</script>
<template>
  <NuxtLayout><NuxtPage :key="route.path.startsWith('/admin')?'admin':String(includePrivate)" /></NuxtLayout>
</template>
