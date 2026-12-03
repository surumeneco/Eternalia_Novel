<script setup lang="ts">
const {t}=useUiLocale();
const {data:auth}=await useFetch<{authenticated:boolean}>('/api/auth/me');
const areas=computed(()=>[
  {to:'/admin/series',label:t('studioKindSeries')},
  {to:'/admin/masters',label:t('masterMaintenance')},
  {to:'/studio/memos',label:t('studioMemos')},
]);
</script>
<template>
  <PageFrame :items="[{label:t('home'),to:'/'},{label:t('adminHome')}]">
    <PageTitle :title="t('adminHome')" />
    <nav v-if="auth?.authenticated" class="reader-list card-grid row row-cols-1 row-cols-md-2" :aria-label="t('adminHome')">
      <div v-for="area in areas" :key="area.to" class="col"><CardLink :to="area.to" :title="area.label" /></div>
    </nav>
  </PageFrame>
</template>
