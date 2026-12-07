<script setup lang="ts">
const { t } = useUiLocale();
const items = computed(() => [
  {label:t('home'),to:'/'},{label:t('adminHome'),to:'/admin'},
  {label:t('masterMaintenance'),to:'/admin/masters'},{label:t('tagMaster')},
]);
</script>
<template>
  <div>
    <TopicPath :items="items" />
    <AdminMasterCatalog type="tags" />
  </div>
</template>
