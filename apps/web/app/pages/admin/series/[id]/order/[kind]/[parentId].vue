<script setup lang="ts">
definePageMeta({ key: route=>route.path });
const route=useRoute();
const scope={seriesId:String(route.params.id),kind:String(route.params.kind),parentId:String(route.params.parentId)};
</script>
<template><AdminSiblingOrder :scope="scope" /></template>
