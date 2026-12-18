<script setup lang="ts">
defineProps<{ items: Array<{ label: string; to?: string }> }>();
</script>

<template>
  <div class="page-frame">
    <TopicPath :items="items" />
    <ReaderPanel><slot /></ReaderPanel>
  </div>
</template>
