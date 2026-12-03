<script setup lang="ts">
import type { ReaderNode } from '~/types/reader';
const {t}=useUiLocale();
const {data:series,pending,error,refresh}=await useFetch<ReaderNode[]>('/api/public/series');
</script>
<template><div><TopicPath :items="[{label:t('home'),to:'/'},{label:t('publishedSeries')}]" />
  <ReaderPanel><h1>{{ t('publishedSeries') }}</h1>
    <ReadingSkeleton v-if="pending" :label="t('loading')" />
    <div v-else-if="error" role="alert"><button type="button" class="inline-action" @click="refresh()">{{ t('retry') }}</button></div>
    <ul v-else class="reader-list card-grid row row-cols-1 row-cols-md-2">
      <li v-for="item in series??[]" :key="item.id" class="col">
        <CardLink :to="'/series/'+item.id" :title="item.content.title" :description="item.content.body.slice(0,150)" />
      </li>
    </ul>
  </ReaderPanel></div></template>
