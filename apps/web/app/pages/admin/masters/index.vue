<script setup lang="ts">
const { t } = useUiLocale();
const items = computed(() => [{label:t('home'),to:'/'},{label:t('adminHome'),to:'/admin'},{label:t('masterMaintenance')}]);
</script>
<template>
  <PageFrame :items="items">
    <PageTitle :title="t('masterMaintenance')" />
    <nav class="reader-list" :aria-label="t('masterMaintenance')">
      <NuxtLink to="/admin/masters/classifications">{{ t('classificationMaster') }}</NuxtLink>
      <NuxtLink to="/admin/masters/tags">{{ t('tagMaster') }}</NuxtLink>
    </nav>
  </PageFrame>
</template>
