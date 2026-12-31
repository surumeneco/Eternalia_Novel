<script setup lang="ts">
const route = useRoute();
</script>
<template>
  <ReaderTimeline :event-id="String(route.params.eventId)" />
</template>
