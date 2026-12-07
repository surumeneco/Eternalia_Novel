<script setup lang="ts">
const route = useRoute();
const { t } = useUiLocale();
const seriesId = computed(() => String(route.params.id));
const { seriesName } = useAdminSeriesNavigation(seriesId, () => t('studioMemos'));
</script>
<template><AuthorMemoEditor :key="seriesId" :series-id="seriesId" :series-title="seriesName" /></template>
