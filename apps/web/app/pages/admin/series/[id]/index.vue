<script setup lang="ts">
import { adminEditPath } from '~/utils/admin-node-route';
// The retired global order page must not resolve as a series identifier.
definePageMeta({ validate: route=>route.params.id!=='order' });
const route=useRoute();
const {t}=useUiLocale();
const id=computed(()=>String(route.params.id));
const {data:auth,pending:authPending}=await useFetch<{authenticated:boolean}>('/api/auth/me');
const {data:context,pending,error,refresh}=await useFetch<{id:string;name:string|null}>(
  computed(()=>'/api/admin/series/'+encodeURIComponent(id.value)+'/context'),{
    immediate:!!auth.value?.authenticated,watch:[auth],
  });
const series=computed(()=>auth.value?.authenticated&&!error.value&&!pending.value&&context.value?.id===id.value&&context.value.name!==null
  ? context.value : undefined);
const title=computed(()=>series.value?.name??t('studioKindSeries'));
const root=computed(()=>'/admin/series/'+encodeURIComponent(id.value));
const breadcrumbs=computed(()=>[
  {label:t('home'),to:'/'},
  {label:t('adminHome'),to:'/admin'},
  {label:t('studioKindSeries'),to:'/admin/series'},
  {label:title.value},
]);
const areas=computed(()=>[
  {to:root.value+'/stories',label:t('studioStoryManagement')},
  {to:root.value+'/settings',label:t('studioSettingsManagement')},
  {to:root.value+'/dictionaries',label:t('studioDictionaryManagement')},
  {to:root.value+'/timeline',label:t('studioTimelineManagement')},
  {to:root.value+'/publication',label:t('studioPublicationManagement')},
  {to:root.value+'/memos',label:t('studioMemos')},
  {to:root.value+'/masters/tags',label:t('tagMaster')},
]);
</script>
<template>
  <PageFrame :items="breadcrumbs">
    <PageTitle :title="title">
      <template #actions>
        <ActionButton v-if="series" :to="adminEditPath(id,'series',series.id)" tone="accent" icon
          :aria-label="series.name + ' - ' + t('pubEdit')" :title="t('pubEdit')"><i class="bi bi-pencil-square" aria-hidden="true" /></ActionButton>
      </template>
    </PageTitle>
    <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
    <p v-else-if="!auth?.authenticated" role="alert">{{ t('studioLoginRequired') }}</p>
    <p v-else-if="error" role="alert" class="error-text">{{ t('studioLibraryLoadError') }}
      <ActionButton variant="solid" @click="refresh()">{{ t('retry') }}</ActionButton></p>
    <ReadingSkeleton v-else-if="pending" :label="t('loading')" />
    <p v-else-if="!series" role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p>
    <nav v-else class="admin-areas card-grid row row-cols-1 row-cols-md-2" :aria-label="title">
      <div v-for="area in areas" :key="area.to" class="col"><CardLink :to="area.to" :title="area.label" /></div>
    </nav>
  </PageFrame>
</template>
