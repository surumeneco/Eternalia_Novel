<script setup lang="ts">
const route=useRoute();
await navigateTo('/admin/series/'+encodeURIComponent(String(route.params.id))+'/timeline/periods',{replace:true,redirectCode:302});
</script>
<template><div /></template>
