<script setup lang="ts">
import AuthorNodeEditor from '~/components/AuthorNodeEditor.vue';
definePageMeta({ validate: route => route.params.kind !== 'tipSection' });
const route=useRoute();
const target=computed(()=>({seriesId:String(route.params.id),kind:String(route.params.kind),parentId:String(route.params.parentId)}));
</script>
<template><AuthorNodeEditor :key="JSON.stringify(target)" :canonical-create="target" /></template>
