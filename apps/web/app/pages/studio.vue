<script setup lang="ts">
import AuthorNodeEditor from '~/components/AuthorNodeEditor.vue';
import type { ReaderKind } from '~/types/reader';
const props = defineProps<{
  canonicalTarget?: { seriesId:string; nodeId:string; kind:ReaderKind };
  canonicalCreate?: { seriesId:string|null; parentId:string|null; kind:string };
}>();
const route = useRoute();
</script>
<template>
  <NuxtPage v-if="route.path.startsWith('/studio/')" />
  <AuthorNodeEditor v-else v-bind="props" />
</template>
