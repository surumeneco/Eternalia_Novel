<script setup lang="ts">
import type { AuthorNode } from '~/types/author';
import type { ReaderKind } from '~/types/reader';
import { adminCreatePath, adminEditPath } from '~/utils/admin-node-route';
import { createDictionarySpellingComparator, dictionaryCharacters } from '~/utils/dictionary-order';
import { commonTimelineYear, parseRelativeYear } from '@eternalia/contracts';
const props=defineProps<{ seriesId?:string; kind:ReaderKind; title:string; editRoot?:string }>();
const {t,language}=useUiLocale();
const upperFilter=ref('');
const parentFilter=ref('');
watch(()=>[props.seriesId,props.kind],()=>{upperFilter.value='';parentFilter.value='';});
const {data:auth,pending:authPending,refresh:refreshAuth}=await useFetch<{authenticated:boolean}>('/api/auth/me');
const {data:nodes,pending,error,refresh}=await useFetch<AuthorNode[]>('/api/admin/nodes',{
  immediate:!!auth.value?.authenticated,watch:[auth],default:()=>[],
});
onMounted(async()=>{await refreshAuth();if(auth.value?.authenticated)await refresh();});
const byId=computed(()=>new Map((nodes.value??[]).map(n=>[n.id,n])));
function ancestry(node:AuthorNode):AuthorNode[]{
  const result:AuthorNode[]=[];const seen=new Set<string>();let current:AuthorNode|undefined=node;
  while(current&&!seen.has(current.id)){result.unshift(current);seen.add(current.id);
    current=current.parentId?byId.value.get(current.parentId):undefined;}
  return result;
}
const parentKind:Record<ReaderKind,ReaderKind|null>={series:null,volume:'series',part:'volume',chapter:'part',
  category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',
  periodization:'series',event:'periodization'};
const inSeries=(n:AuthorNode)=>!props.seriesId||ancestry(n)[0]?.id===props.seriesId;
const directKind=computed(()=>parentKind[props.kind]);
const upperParents=computed(()=>(nodes.value??[]).filter(n=>n.kind==='volume'&&inSeries(n)));
const eligibleParents=computed(()=>(nodes.value??[]).filter(n=>n.kind===directKind.value&&inSeries(n)&&
  (props.kind!=='chapter'||!upperFilter.value||n.parentId===upperFilter.value)));
const selectedParent=computed(()=>eligibleParents.value.find(n=>n.id===parentFilter.value)??
  (eligibleParents.value.length===1?eligibleParents.value[0]:undefined));
watch(eligibleParents,parents=>{
  if(!parents.some(n=>n.id===parentFilter.value))parentFilter.value=parents.length===1?parents[0]!.id:'';
},{immediate:true});
watch(upperParents,parents=>{if(!parents.some(n=>n.id===upperFilter.value))upperFilter.value='';});
const hasParentFilter=computed(()=>!!directKind.value&&directKind.value!=='series');
const records=computed(()=>{
  const rows=(nodes.value??[]).filter(node=>node.kind===props.kind&&inSeries(node)&&
    (props.kind!=='chapter'||!upperFilter.value||ancestry(node).some(n=>n.kind==='volume'&&n.id===upperFilter.value))&&
    (!selectedParent.value||node.parentId===selectedParent.value.id));
  if(props.kind!=='word')return rows.sort((a,b)=>a.order-b.order||a.draft.title.localeCompare(b.draft.title,'ja'));
  // When showing all languages, group by their own manual order, then compare
  // only words belonging to the same language using that language's draft alphabet.
  const comparators=new Map(eligibleParents.value.map(parent=>[
    parent.id,createDictionarySpellingComparator(dictionaryCharacters(parent.draft.details.characters)),
  ]));
  const fallback=createDictionarySpellingComparator();
  return rows.sort((a,b)=>{
    if(a.parentId!==b.parentId){
      const pa=a.parentId?byId.value.get(a.parentId):undefined;
      const pb=b.parentId?byId.value.get(b.parentId):undefined;
      return (pa?.order??0)-(pb?.order??0)||(a.parentId??'').localeCompare(b.parentId??'');
    }
    const compare=(a.parentId?comparators.get(a.parentId):undefined)??fallback;
    return compare({id:a.id,content:a.draft},{id:b.id,content:b.draft});
  });
});
const parentColumns=computed<ReaderKind[]>(()=>{
  const columns:ReaderKind[]=props.kind==='chapter'?['volume','part']:hasParentFilter.value?[directKind.value!]:[];
  return columns.filter(kind=>!(kind==='volume'&&props.kind==='chapter'&&(upperFilter.value||selectedParent.value))&&
    !(kind===directKind.value&&selectedParent.value));
});
const wording=(ja:string,en:string)=>language.value==='en'?en:ja;
function parentHeading(kind:ReaderKind):string{
  switch(kind){
    case 'volume':return t('readerKindVolume');
    case 'part':return t('readerKindPart');
    case 'category':return t('readerKindCategory');
    case 'tip':return t('readerKindTip');
    case 'language':return t('readerKindLanguage');
    case 'periodization':return t('readerKindPeriodization');
    default:return t('studioKindLabel');
  }
}
function parentTitle(node:AuthorNode,kind:ReaderKind):string{
  return ancestry(node).find(n=>n.id!==node.id&&n.kind===kind)?.draft.title??'—';
}
function draftCommonYear(node:AuthorNode):number|null{
  const period=node.parentId?byId.value.get(node.parentId):undefined;
  return period?.kind==='periodization'&&inSeries(period)
    ? commonTimelineYear(period.draft.details.relativeYears,node.draft.details.year):null;
}
function editorPath(node:AuthorNode):string{
  return adminEditPath(props.seriesId??node.id,node.kind,node.id);
}
</script>
<template>
  <div><ReaderPanel><h1>{{ title }}</h1>
    <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
    <div v-else-if="!auth?.authenticated" role="alert">{{ t('studioLoginRequired') }}</div>
    <template v-else>
      <slot name="navigation" />
      <div v-if="!pending&&!error" class="grid-controls">
        <div v-if="hasParentFilter" class="grid-filters">
          <label v-if="kind==='chapter'">{{ parentHeading('volume') }}
            <select v-model="upperFilter" data-parent-filter="volume">
              <option value="">{{ t('studioFilterAll') }}</option>
              <option v-for="parent in upperParents" :key="parent.id" :value="parent.id">{{ parent.draft.title }}</option>
            </select>
          </label>
          <label v-if="directKind">{{ parentHeading(directKind) }}
            <select v-model="parentFilter" :data-parent-filter="directKind">
              <option value="" :disabled="eligibleParents.length===1">{{ t('studioFilterAll') }}</option>
              <option v-for="parent in eligibleParents" :key="parent.id" :value="parent.id">{{ parent.draft.title }}</option>
            </select>
          </label>
        </div>
        <div class="grid-create">
          <NuxtLink v-if="kind==='series'" :to="adminCreatePath(null,'series',null)">{{ t('studioNewSeries') }}</NuxtLink>
          <NuxtLink v-else-if="selectedParent&&seriesId" :to="adminCreatePath(seriesId,kind,selectedParent.id)">
            {{ t('studioCreate') }} ({{ selectedParent.draft.title }})
          </NuxtLink>
          <p v-else-if="hasParentFilter&&directKind">{{ wording(parentHeading(directKind)+'を選択してください。','Select '+parentHeading(directKind)+' to add an item.') }}</p>
        </div>
      </div>
      <p v-if="error" role="alert" class="error-text">{{ t('studioLibraryLoadError') }}
        <button type="button" class="inline-action" @click="refresh()">{{ t('retry') }}</button></p>
      <p v-else-if="pending" role="status">{{ t('loading') }}</p>
      <div v-else class="admin-grid-scroller">
        <table class="admin-node-grid"><thead><tr><th scope="col">{{ t('studioNameHeading') }}</th>
          <th v-for="parent in parentColumns" :key="parent" scope="col">{{ parentHeading(parent) }}</th>
          <th v-if="kind==='language'" scope="col">{{ t('languageUsagePeriod') }}</th>
          <th v-if="kind==='periodization'" scope="col">{{ t('readerPeriodZeroCommonYear') }}</th>
          <template v-if="kind==='event'">
            <th scope="col">{{ t('readerTimelineLocalYear') }}</th><th scope="col">{{ t('readerCommonYear') }}</th>
          </template>
          <th v-if="kind!=='word'" scope="col">{{ language==='en'?'Order':'表示順' }}</th><th scope="col">{{ t('pubSelfLabel') }}</th>
          <th scope="col">{{ t('pubSnapshotLabel') }}</th><th scope="col">{{ t('pubEdit') }}</th></tr></thead>
          <tbody><tr v-for="node in records" :key="node.id">
            <th scope="row"><NuxtLink v-if="kind==='series'" :to="'/admin/series/'+encodeURIComponent(node.id)">{{ node.draft.title }}</NuxtLink><template v-else>{{ node.draft.title }}</template></th>
            <td v-for="parent in parentColumns" :key="parent">{{ parentTitle(node,parent) }}</td>
            <td v-if="kind==='language'">{{ node.draft.details.usagePeriod || t('pubUnset') }}</td>
            <td v-if="kind==='periodization'">{{ parseRelativeYear(node.draft.details.relativeYears) ?? t('readerRefYearUnavailable') }}</td>
            <template v-if="kind==='event'">
              <td>{{ parseRelativeYear(node.draft.details.year) ?? t('readerRefYearUnavailable') }}</td>
              <td>{{ draftCommonYear(node) ?? t('readerRefYearUnavailable') }}</td>
            </template>
            <td v-if="kind!=='word'">{{ node.order }}</td>
            <td>{{ node.isPublic?t('pubPublic'):t('pubPrivate') }}</td>
            <td>{{ node.published?t('pubYes'):t('pubNo') }}</td>
            <td><NuxtLink :to="editorPath(node)">{{ t('pubEdit') }}</NuxtLink></td>
          </tr></tbody>
        </table>
        <p v-if="!records.length">{{ t('studioEmpty') }}</p>
      </div>
    </template>
  </ReaderPanel></div>
</template>
<style scoped>
.grid-filters { display:flex; flex-wrap:wrap; gap:1rem; }
.grid-filters label { display:grid; gap:.4rem; min-width:0; }
.grid-filters select { min-width:0; max-width:100%; padding:.5rem; }
.grid-create { display:flex;flex-wrap:wrap;gap:.65rem;margin:1rem 0; }
.grid-create a { padding:.35rem .6rem;border:1px solid var(--color-border-base); }
.admin-grid-scroller { overflow-x:auto; }
.admin-node-grid { width:100%;border-collapse:collapse; }
.admin-node-grid td,.admin-node-grid th { padding:.65rem;text-align:left;border-bottom:1px solid var(--color-border-base); }
.admin-node-grid tbody tr:hover { background:var(--color-background-soft); }
</style>
