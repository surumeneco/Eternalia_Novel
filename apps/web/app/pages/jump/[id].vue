<script setup lang="ts">
import type { ReaderNode } from '~/types/reader';
import { publicNodeRoute } from '~/utils/public-node-route';
const route=useRoute();
const {t}=useUiLocale();
const id=computed(()=>String(route.params.id));
const {data:path,error,pending,refresh}=await useFetch<ReaderNode[]>(()=>'/api/public/items/'+encodeURIComponent(id.value)+'/path');
const destination=computed(()=>error.value?null:publicNodeRoute(path.value??[],id.value));
const unavailable=computed(()=>isPublicUnavailable(error.value)||(!error.value&&!pending.value&&!destination.value));
async function resolveDestination(){
  if(destination.value) await navigateTo(destination.value,{replace:true,redirectCode:302});
}
async function retry(){await refresh();await resolveDestination();}
if(destination.value) await resolveDestination();
else if(import.meta.server){
  const event=useRequestEvent();
  if(event)setResponseStatus(event,unavailable.value?404:503);
}
</script>
<template><div><ReaderPanel>
  <ReadingSkeleton v-if="pending" :label="t('loading')" />
  <div v-else role="alert">
    <h1>{{ t(unavailable?'readerErrorNotPublic':'readerLoadFailure') }}</h1>
    <button v-if="!unavailable" type="button" class="inline-action" @click="retry">{{ t('retry') }}</button>
    <NuxtLink to="/">{{ t('home') }}</NuxtLink>
  </div>
</ReaderPanel></div></template>
