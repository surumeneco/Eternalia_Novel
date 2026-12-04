<script setup lang="ts">
import type { AuthorNode } from '~/types/author';
import { adminEditPath } from '~/utils/admin-node-route';
const route=useRoute();
const {t}=useUiLocale();
const id=computed(()=>String(route.params.id));
const {data:auth,pending:authPending}=await useFetch<{authenticated:boolean}>('/api/auth/me');
const {data:nodes,pending,error,refresh}=await useFetch<AuthorNode[]>('/api/admin/nodes',{
  key:'admin-series-context',immediate:!!auth.value?.authenticated,watch:[auth],default:()=>[],
});
const series=computed(()=>auth.value?.authenticated&&!error.value&&!pending.value
  ? nodes.value?.find(node=>node.kind==='series'&&node.id===id.value) : undefined);
const title=computed(()=>series.value?.draft.title??t('studioKindSeries'));
const root=computed(()=>'/admin/series/'+encodeURIComponent(id.value));
const breadcrumbs=computed(()=>[
  {label:t('home'),to:'/'},
  {label:t('adminHome'),to:'/admin'},
  {label:t('studioKindSeries'),to:'/admin/series'},
  {label:title.value},
]);
const areas=computed(()=>[
  {to:root.value+'/stories',label:t('stories')},
  {to:root.value+'/settings',label:t('tips')},
  {to:root.value+'/dictionaries',label:t('dictionaries')},
  {to:root.value+'/timeline',label:t('timeline')},
  {to:root.value+'/publication',label:t('studioPublicationManagement')},
  {to:root.value+'/memos',label:t('studioMemos')},
  {to:root.value+'/masters/tags',label:t('tagMaster')},
  {to:{path:'/studio/order',query:{series:id.value}},label:t('studioReorder')},
]);
</script>
<template>
  <PageFrame :items="breadcrumbs">
    <PageTitle :title="title">
      <template #actions>
        <NuxtLink v-if="series" :to="adminEditPath(id,'series',series.id)" class="inline-action action-primary">{{ t('pubEdit') }}</NuxtLink>
      </template>
    </PageTitle>
    <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
    <p v-else-if="!auth?.authenticated" role="alert">{{ t('studioLoginRequired') }}</p>
    <p v-else-if="error" role="alert" class="error-text">{{ t('studioLibraryLoadError') }}
      <button type="button" class="inline-action" @click="refresh()">{{ t('retry') }}</button></p>
    <ReadingSkeleton v-else-if="pending" :label="t('loading')" />
    <p v-else-if="!series" role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p>
    <nav v-else class="admin-areas card-grid row row-cols-1 row-cols-md-2" :aria-label="title">
      <div v-for="area in areas" :key="typeof area.to === 'string' ? area.to : 'reorder'" class="col"><CardLink :to="area.to" :title="area.label" /></div>
    </nav>
  </PageFrame>
</template>
