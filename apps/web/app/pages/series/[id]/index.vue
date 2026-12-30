<script setup lang="ts">
const {readerRoot}=useReaderScope();
import type { ReaderNode } from '~/types/reader';
const {t}=useUiLocale();
const route=useRoute();
const id=computed(()=>String(route.params.id));
const {data:item,pending,error,refresh,clear}=await useReaderFetch<ReaderNode>('series-detail',
  ()=>readerRoot.value+'/items/'+encodeURIComponent(id.value));
const {revalidating}=usePublicReaderRevalidation([{clear,refresh}]);
const series=computed(()=>item.value?.kind==='series'&&item.value.id===id.value?item.value:undefined);
const unavailable=computed(()=>isPublicUnavailable(error.value)||(!error.value&&!series.value));
if (import.meta.server) usePublicDocumentStatus(unavailable.value, error.value);
const hasContent=computed(()=>!error.value&&!pending.value&&!revalidating.value&&!!series.value);
const areas=computed(()=>[
  {label:t('stories'),to:'/series/'+id.value+'/stories'},
  {label:t('tips'),to:'/series/'+id.value+'/settings'},
  {label:t('dictionaries'),to:'/series/'+id.value+'/dictionaries'},
  {label:t('timeline'),to:'/series/'+id.value+'/timeline'},
]);
</script>
<template>
  <PageFrame :items="[{label:t('home'),to:'/'},{label:hasContent ? series!.content.title : t('readerKindSeries')}]">
      <ReadingSkeleton v-if="revalidating||pending" :label="t('readerLoadingSeries')" />
      <div v-else-if="error||!series" role="alert"><PageTitle :title="t(unavailable?'readerErrorNotPublic':'readerLoadFailure')" />
        <button v-if="!unavailable" class="inline-action action-primary" type="button" @click="refresh()">{{ t('retry') }}</button></div>
      <template v-else>
        <PageTitle :title="series.content.title">
          <template #actions><AuthorEditLink :title="series.content.title" :item-id="series.id" item-kind="series" :series-id="id" /></template>
        </PageTitle>
        <RecentUpdateDates :author-status="series.authorStatus" :public-since="series.publicSince" :published-at="series.publishedAt" />
        <RichContent v-if="series.content.body" :source="series.content.body" />
        <nav class="series-areas card-grid row row-cols-1 row-cols-md-2" :aria-label="t('readerSeriesAreas')">
          <div v-for="area in areas" :key="area.to" class="col"><CardLink :to="area.to" :title="area.label" /></div>
        </nav>
      </template>
  </PageFrame>
</template>
<style scoped>
.series-areas { margin-top:1rem; }
</style>
