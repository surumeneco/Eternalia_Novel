<script setup lang="ts">
const route = useRoute();
const { t } = useUiLocale();
const seriesId = computed(() => String(route.params.id));
const { items } = useAdminSeriesNavigation(seriesId, () => t('tagMaster'));
</script>
<template>
  <div>
    <TopicPath :items="items" />
    <AdminMasterCatalog :key="seriesId" type="tags" :series-id="seriesId" />
  </div>
</template>
