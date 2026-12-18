<script setup lang="ts">
import { tokenizeRichContent } from '~/utils/rich-content-tokenizer';
const props = defineProps<{ source:string }>();
const tokens = computed(() => tokenizeRichContent(props.source));
</script>

<template>
  <template v-for="(token, index) in tokens" :key="index">
    <ruby v-if="token.reading">{{ token.base }}<rt>{{ token.reading }}</rt></ruby>
    <template v-else>{{ token.base }}</template>
  </template>
</template>

<style scoped>
ruby rt { font-size:.6em; }
</style>
