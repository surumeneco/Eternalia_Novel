<script setup lang="ts">
const route=useRoute();
const {t}=useUiLocale();
const {data:auth}=await useFetch<{authenticated:boolean}>('/api/auth/me');
const root=computed(()=>'/admin/series/'+route.params.id);
const areas=computed(()=>[
  {to:root.value+'/stories',label:t('stories')},
  {to:root.value+'/settings',label:t('tips')},
  {to:root.value+'/dictionaries',label:t('dictionaries')},
  {to:root.value+'/timeline',label:t('timeline')},
  {to:root.value+'/publication',label:t('studioPublicationManagement')},
  {to:{path:'/studio/order',query:{series:String(route.params.id)}},label:t('studioReorder')},
]);
</script>
<template>
  <div><ReaderPanel><h1>{{t('adminHome')}}</h1>
    <nav v-if="auth?.authenticated" class="admin-areas card-grid row row-cols-1 row-cols-md-2" :aria-label="t('adminHome')">
      <div v-for="area in areas" :key="typeof area.to === 'string' ? area.to : 'reorder'" class="col"><CardLink :to="area.to" :title="area.label" /></div>
    </nav>
  </ReaderPanel></div>
</template>
