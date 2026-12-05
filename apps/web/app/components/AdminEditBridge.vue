<script setup lang="ts">
import type {AuthorNode} from '~/types/author';
import type {ReaderKind} from '~/types/reader';
import AuthorNodeEditor from '~/components/AuthorNodeEditor.vue';
import { useDuplicateWordHandoff } from '~/composables/useDuplicateWordHandoff';
const props=defineProps<{ seriesId:string; nodeId:string; kind:ReaderKind }>();
const {t}=useUiLocale();
const handoff=useDuplicateWordHandoff();
const handoffApplies=computed(()=>{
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
const {data:nodes,refresh}=await useFetch<AuthorNode[]>('/api/admin/nodes',{immediate:!!auth.value?.authenticated,watch:[auth]});
onMounted(async()=>{await refreshAuth();if(auth.value?.authenticated)await refresh();});
const byId=computed(()=>new Map((nodes.value??[]).map(n=>[n.id,n])));
const valid=computed(()=>{
  let node=byId.value.get(props.nodeId);
  if(!node||node.kind!==props.kind)return false;
  const seen=new Set<string>();
  while(node&&!seen.has(node.id)){
    if(node.kind==='series')return node.id===props.seriesId;
    seen.add(node.id);node=node.parentId?byId.value.get(node.parentId):undefined;
  }
  return false;
});
</script>
<template><div class="admin-editor-page">
  <div v-if="!auth?.authenticated" role="alert"><ReaderPanel>{{ t('studioLoginRequired') }}</ReaderPanel></div>
  <AuthorNodeEditor v-else-if="valid || handoffApplies || handoffEntryKey === editorKey" :key="JSON.stringify([seriesId,nodeId,kind])" :canonical-target="{seriesId,nodeId,kind}" />
  <ReaderPanel v-else><h1>{{ t('readerErrorNotPublic') }}</h1></ReaderPanel>
</div></template>
<style scoped>
.admin-editor-page :deep(.studio-sidebar){display:none;}
.admin-editor-page :deep(.studio-grid){grid-template-columns:minmax(0,1fr);}
</style>
