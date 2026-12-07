<script setup lang="ts">
const { t } = useUiLocale();
import type { ReaderKind } from '~/types/reader';
import { adminEditPath } from '~/utils/admin-node-route';
const props = defineProps<{ itemId: string; itemKind:ReaderKind; seriesId?:string; area?:'stories'|'settings'|'dictionaries'|'timeline' }>();
const destination=computed(()=>props.area&&props.seriesId?'/admin/series/'+encodeURIComponent(props.seriesId)+'/'+props.area:props.itemKind==='series' ? adminEditPath(props.itemId,'series',props.itemId) :
  props.seriesId ? adminEditPath(props.seriesId,props.itemKind,props.itemId) : null);
const {data:session}=useNuxtData<{authenticated:boolean}>('eternalia-author-menu-auth');
const clientReady=ref(false);
onMounted(()=>{clientReady.value=true;});
const isAuthor=computed(()=>clientReady.value&&session.value?.authenticated===true);
</script>

<template>
  <NuxtLink v-if="isAuthor && destination" :to="destination" class="author-edit-link inline-action">
    {{ t(props.area?'readerAreaManage':'readerAuthorEdit') }}
  </NuxtLink>
</template>
