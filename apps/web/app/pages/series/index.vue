<script setup lang="ts">
const {readerRoot}=useReaderScope();
import { richContentExcerpt } from '~/utils/rich-content-tokenizer';
import type { ReaderNode } from '~/types/reader';
const {t}=useUiLocale();
const {data:series,pending,error,refresh,clear}=await useReaderFetch<ReaderNode[]>('series',()=>readerRoot.value+'/series');
const {revalidating}=usePublicReaderRevalidation([{clear,refresh}]);
</script>
<template><div><TopicPath :items="[{label:t('home'),to:'/'},{label:t('publishedSeries')}]" />
  <ReaderPanel><PageTitle :title="t('publishedSeries')">
    <template #actions><AuthorCreateLink kind="series" :label="t('studioNewSeries')" /></template>
  </PageTitle>
    <ReadingSkeleton v-if="pending||revalidating" :label="t('loading')" />
    <div v-else-if="error" role="alert"><p class="error-text">{{ t('seriesLoadError') }}</p><button type="button" class="inline-action action-primary" @click="refresh()">{{ t('retry') }}</button></div>
    <ul v-else-if="series?.length" class="reader-list card-grid row row-cols-1 row-cols-md-2">
      <li v-for="item in series??[]" :key="item.id" class="col">
        <CardLink :to="'/series/'+item.id" :title="item.content.title" :description="richContentExcerpt(item.content.body??'')">
          <RecentUpdateDates :author-status="item.authorStatus" :public-since="item.publicSince" :published-at="item.publishedAt" />
        </CardLink>
      </li>
    </ul>
    <p v-else>{{ t('seriesEmpty') }}</p>
  </ReaderPanel></div></template>
