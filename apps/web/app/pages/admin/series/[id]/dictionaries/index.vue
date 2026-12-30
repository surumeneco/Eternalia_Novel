<script setup lang="ts">
const route=useRoute();
const {t}=useUiLocale();
</script>
<template>
  <AdminNodeGrid :series-id="String(route.params.id)" kind="language" :title="t('dictionaries')" />
</template>
