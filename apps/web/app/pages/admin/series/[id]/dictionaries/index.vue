<script setup lang="ts">
const route=useRoute();
const {t}=useUiLocale();
const seriesId=computed(()=>String(route.params.id));
const root=computed(()=>'/admin/series/'+encodeURIComponent(seriesId.value)+'/dictionaries');
</script>
<template>
  <AdminNodeGrid :series-id="seriesId" kind="language" :title="t('dictionaries')">
    <template #navigation>
      <nav class="action-row" :aria-label="t('dictionaries')">
        <NuxtLink :to="root+'/words'" class="inline-action">{{ t('word') }}</NuxtLink>
        <NuxtLink :to="root+'/grammar'" class="inline-action">{{ t('grammar') }}</NuxtLink>
      </nav>
    </template>
  </AdminNodeGrid>
</template>
