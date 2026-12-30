<script setup lang="ts">
import type { AdminGridNode } from '@eternalia/contracts';
const { t, language } = useUiLocale();
const wording=(ja:string,en:string)=>language.value==='en'?en:ja;
const {data,pending,error,refresh}=await useFetch<AdminGridNode[]>('/api/admin/grid/series',{default:()=>[]});
const series=computed(()=>data.value??[]);
const items = computed(() => [{label:t('home'),to:'/'},{label:t('adminHome'),to:'/admin'},{label:t('masterMaintenance')}]);
</script>
<template>
  <PageFrame :items="items">
    <PageTitle :title="t('masterMaintenance')" />
    <nav class="reader-list" :aria-label="t('masterMaintenance')">
      <NuxtLink to="/admin/masters/classifications">{{ t('classificationMaster') }}</NuxtLink>
    </nav>
    <section aria-labelledby="series-tags-heading">
      <h2 id="series-tags-heading">{{ t('tagMaster') }}</h2>
      <p>{{ wording('管理するシリーズを選択してください。','Choose a series to manage its tags.') }}</p>
      <p v-if="pending" role="status">{{ t('loading') }}</p>
      <div v-else-if="error" role="alert" class="error-text">
        {{ t('studioLibraryLoadError') }}
        <button type="button" class="inline-action action-primary" @click="refresh()">{{ t('retry') }}</button>
      </div>
      <p v-else-if="!series.length">{{ wording('登録されたシリーズがありません。','No series has been registered.') }} <NuxtLink to="/admin/series">{{ t('studioKindSeries') }}</NuxtLink></p>
      <ul v-else class="reader-list">
        <li v-for="node in series" :key="node.id">
          <NuxtLink :to="'/admin/series/'+encodeURIComponent(node.id)+'/masters/tags'">{{ node.draft.title }}</NuxtLink>
        </li>
      </ul>
    </section>
  </PageFrame>
</template>
