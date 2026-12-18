<script setup lang="ts">
const route=useRoute();const {t}=useUiLocale();
const root=computed(()=>'/admin/series/'+encodeURIComponent(String(route.params.id))+'/timeline');
</script>
<template>
  <div><AdminNodeGrid :series-id="String(route.params.id)" kind="periodization" :title="t('studioKindPeriodization')">
    <template #navigation>
      <nav class="action-row" :aria-label="t('timeline')">
        <NuxtLink :to="root+'/periods'" class="inline-action" aria-current="page">{{t('studioKindPeriodization')}}</NuxtLink>
        <NuxtLink :to="root+'/events'" class="inline-action">{{t('event')}}</NuxtLink>
      </nav>
    </template>
  </AdminNodeGrid></div>
</template>
<style scoped>
a[aria-current="page"] {font-weight:700;text-decoration:underline;}
</style>
