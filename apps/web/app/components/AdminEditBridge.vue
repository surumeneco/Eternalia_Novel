<script setup lang="ts">
import type {ReaderKind} from '~/types/reader';
import AuthorNodeEditor from '~/components/AuthorNodeEditor.vue';
import { useCreatedWordBuffer, useDuplicateWordHandoff } from '~/composables/useDuplicateWordHandoff';
const props=defineProps<{ seriesId:string; nodeId:string; kind:ReaderKind }>();
const {t}=useUiLocale();
const handoff=useDuplicateWordHandoff();
const created=useCreatedWordBuffer();
const handoffApplies=computed(()=>{
  if(props.kind==='word' && created.value?.seriesId===props.seriesId && created.value.id===props.nodeId)return true;
  const value=handoff.value;
  if(!value||props.kind!=='word'||value.source.seriesId!==props.seriesId)return false;
  return value.phase==='pending'?value.targetId===props.nodeId:
    value.source.kind==='edit'&&value.source.nodeId===props.nodeId;
});
// The admitted editor itself validates a fresh author snapshot before showing
// or consuming the handoff. A failed bridge refresh must not unmount it mid-recovery.
const editorKey=computed(()=>JSON.stringify([props.seriesId,props.nodeId,props.kind]));
const handoffEntryKey=ref<string|null>(null);
watch([editorKey,handoffApplies],([key,applies])=>{
  if(applies)handoffEntryKey.value=key;
  else if(handoffEntryKey.value!==key)handoffEntryKey.value=null;
},{immediate:true});
const {data:auth,refresh:refreshAuth}=await useFetch<{authenticated:boolean}>('/api/auth/me');
const entryUrl=computed(()=>'/api/admin/series/'+encodeURIComponent(props.seriesId)+
  '/editor-entry/'+encodeURIComponent(props.kind)+'/'+encodeURIComponent(props.nodeId));
const requestFetch=useRequestFetch();
const {data:entry,error,refresh}=await useAsyncData(computed(()=> 'admin-editor-entry:'+entryUrl.value),async()=>{
  const url=entryUrl.value;
  if(!auth.value?.authenticated)return {url,admitted:false};
  const result=await requestFetch<{admitted:boolean}>(url);
  return {url,admitted:result.admitted===true};
},{immediate:!!auth.value?.authenticated,watch:[auth]});
onMounted(async()=>{await refreshAuth();if(auth.value?.authenticated)await refresh();});
const valid=computed(()=>!error.value&&entry.value?.url===entryUrl.value&&entry.value.admitted===true);
</script>
<template><div class="admin-editor-page">
  <div v-if="!auth?.authenticated" role="alert"><ReaderPanel>{{ t('studioLoginRequired') }}</ReaderPanel></div>
  <AuthorNodeEditor v-else-if="valid || handoffApplies || handoffEntryKey === editorKey" :key="JSON.stringify([seriesId,nodeId,kind])" :canonical-target="{seriesId,nodeId,kind}" />
  <ReaderPanel v-else><h1>{{ t('readerErrorNotPublic') }}</h1></ReaderPanel>
</div></template>
