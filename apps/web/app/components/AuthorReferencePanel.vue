<script setup lang="ts">
import type { AuthorNode } from '~/types/author';
import {parseWordMeanings,parseLanguageWordClasses,parseRelativeYear,commonTimelineYear} from '@eternalia/contracts';
const { t } = useUiLocale();
const props=defineProps<{ selectedId:string; nodes:AuthorNode[] }>();
const query=ref('');
const referenceKinds=['tip','language','word','grammar','periodization','event','memo'] as const;
interface ReferenceMemo { id:string; seriesId:string; title:string; body:string; }
interface MemoEntry { kind:'memo'; id:string; seriesId:string; draft:{title:string;body:string}; }
type ReferenceEntry=AuthorNode|MemoEntry;
type ReferenceKind=typeof referenceKinds[number];
const kindFilter=ref<'all'|ReferenceKind>('all');
const highlightedId=ref('');
const byId=computed(()=>new Map(props.nodes.map(node=>[node.id,node])));
const seriesId=computed(()=>{
  let node=byId.value.get(props.selectedId);
  const seen=new Set<string>();
  while(node && !seen.has(node.id)) {
    if(node.kind==='series') return node.id;
    seen.add(node.id);
    node=node.parentId?byId.value.get(node.parentId):undefined;
  }
  return '';
});
const memos=ref<ReferenceMemo[]>([]);
const memoStatus=ref<'idle'|'loading'|'ready'|'failed'>('idle');
let generation=0;
let mounted=false;
async function loadMemos(){
  const scope=seriesId.value,request=++generation;
  memos.value=[];
  memoStatus.value=scope?'loading':'idle';
  if(!scope)return;
  try{
    const records=await $fetch<ReferenceMemo[]>('/api/admin/series/'+encodeURIComponent(scope)+'/memos');
    if(request!==generation||scope!==seriesId.value||!mounted)return;
    memos.value=records.filter(memo=>memo.seriesId===scope);
    memoStatus.value='ready';
  }catch{
    if(request===generation&&scope===seriesId.value&&mounted)memoStatus.value='failed';
  }
}
onMounted(()=>{mounted=true;void loadMemos();});
watch(seriesId,()=>{highlightedId.value='';if(mounted)void loadMemos();});
onBeforeUnmount(()=>{mounted=false;generation++;});
function parentOf(node:AuthorNode){return node.parentId?byId.value.get(node.parentId):undefined;}
function parentLabel(node:ReferenceEntry){if(node.kind==='memo')return '';const parent=parentOf(node);return parent&&parent.kind!=='series'?parent.draft.title:'';}
function draftMeanings(node:AuthorNode){
  if(node.kind!=='word')return [];
  try{
    const classes=new Map(parseLanguageWordClasses(parentOf(node)?.draft.details.wordClasses??'[]').map(c=>[c.id,c.name]));
    return parseWordMeanings(node.draft.details.meanings??'[]').map(meaning=>({...meaning,partOfSpeech:classes.get(meaning.partOfSpeechId)??'',etymologies:meaning.etymologies.map(origin=>({...origin,wordTitle:origin.wordId ? byId.value.get(origin.wordId)?.draft.title : undefined,languageTitle:origin.languageId ? byId.value.get(origin.languageId)?.draft.title : undefined}))}));
  }catch{return [];}
}
function timelineFields(node:AuthorNode){
  if(node.kind==='periodization')return {offset:parseRelativeYear(node.draft.details.relativeYears),local:null,common:null};
  if(node.kind==='event')return {offset:null,local:parseRelativeYear(node.draft.details.year),common:commonTimelineYear(parentOf(node)?.draft.details.relativeYears,node.draft.details.year)};
  return {offset:null,local:null,common:null};
}
const nodeEntries=computed(()=>props.nodes.filter(node=>{
  if(!seriesId.value || node.id===props.selectedId || !referenceKinds.includes(node.kind as ReferenceKind)) return false;
  if(kindFilter.value!=='all' && node.kind!==kindFilter.value) return false;
  let current:AuthorNode|undefined=node;
  const visited=new Set<string>();
  while(current && current.kind!=='series' && !visited.has(current.id)) {
    visited.add(current.id);
    current=current.parentId?byId.value.get(current.parentId):undefined;
  }
  if(current?.id!==seriesId.value) return false;
  const needle=query.value.trim().toLocaleLowerCase();
  if (!needle) return true;
  const fields = [node.draft.title, node.draft.body,parentLabel(node)];
  if(node.kind==='word')for(const meaning of draftMeanings(node))fields.push(meaning.definition,meaning.partOfSpeech,...meaning.etymologies.map(e=>e.note));
  if(node.kind==='periodization'||node.kind==='event')for(const year of Object.values(timelineFields(node)))if(year!==null)fields.push(String(year));
  if (node.kind === 'tip') {
    for (const section of props.nodes) {
      if (section.kind === 'tipSection' && section.parentId === node.id) {
        fields.push(section.draft.title, section.draft.body);
      }
    }
  }
  return fields.some(value => value.toLocaleLowerCase().includes(needle));
}));
const memoEntries=computed<MemoEntry[]>(()=>{
  if(kindFilter.value!=='all'&&kindFilter.value!=='memo')return [];
  const needle=query.value.trim().toLocaleLowerCase();
  return memos.value.filter(memo=>memo.seriesId===seriesId.value&&[memo.title,memo.body].some(value=>value.toLocaleLowerCase().includes(needle)))
    .map(memo=>({kind:'memo',id:memo.id,seriesId:memo.seriesId,draft:{title:memo.title,body:memo.body}}));
});
const entries=computed<ReferenceEntry[]>(()=>[...nodeEntries.value,...memoEntries.value].sort((a,b)=>a.draft.title.localeCompare(b.draft.title,'ja')).slice(0,100));
const active=computed(()=>entries.value.find(node=>node.id===highlightedId.value)??null);
const activeNode=computed(()=>active.value&&active.value.kind!=='memo'?active.value:null);
const activeSections=computed(()=>activeNode.value?.kind==='tip'
  ? props.nodes.filter(node=>node.kind==='tipSection' && node.parentId===activeNode.value?.id)
      .sort((a,b)=>a.order-b.order || a.draft.title.localeCompare(b.draft.title,'ja'))
  : []);
const labels = computed<Record<ReferenceKind,string>>(() => ({tip:t('readerKindTip'),language:t('readerKindLanguage'),word:t('readerKindWord'),grammar:t('readerKindGrammar'),periodization:t('readerKindPeriodization'),event:t('readerKindEvent'),memo:t('studioMemos')}));
const activeYears=computed(()=>activeNode.value?timelineFields(activeNode.value):{offset:null,local:null,common:null});
watch(()=>props.selectedId,()=>{highlightedId.value='';});
</script>

<template>
  <section class="author-reference" :aria-label="t('readerRefAria')">
    <details open>
    <summary>{{ t('readerRefTitle') }}</summary>
    <p class="note">{{ t('readerRefDescription') }}</p>
    <div class="reference-filters">
      <label>{{ t('searchQueryLabel') }}
        <input v-model="query" type="search" :placeholder="t('readerRefSearchPlaceholder')" />
      </label>
      <label>{{ t('readerRefKind') }}
        <select v-model="kindFilter">
          <option value="all">{{ t('studioFilterAll') }}</option>
          <option v-for="kind in referenceKinds" :key="kind" :value="kind">{{ labels[kind] }}</option>
        </select>
      </label>
    </div>
    <p v-if="memoStatus==='loading'&&(kindFilter==='all'||kindFilter==='memo')" role="status">{{ t('loading') }}</p>
    <p v-if="memoStatus==='failed'&&(kindFilter==='all'||kindFilter==='memo')" class="error-text" role="alert">
      {{ t('memoLoadError') }} <button type="button" class="inline-action" @click="loadMemos">{{ t('retry') }}</button>
    </p>
    <p v-if="!entries.length&&(!(kindFilter==='all'||kindFilter==='memo')||memoStatus==='ready')" class="note">{{ t('readerRefNone') }}</p>
    <ul v-if="entries.length" class="reference-list">
      <li v-for="entry in entries" :key="entry.id">
        <button type="button" class="inline-action" :aria-pressed="highlightedId===entry.id"
          :aria-describedby="parentLabel(entry)?'reference-parent-'+entry.id:undefined"
          @click="highlightedId=highlightedId===entry.id?'':entry.id">
          {{ labels[entry.kind as ReferenceKind] }}：{{ entry.draft.title }}
        </button>
        <span v-if="parentLabel(entry)" :id="'reference-parent-'+entry.id" class="note reference-parent">{{ parentLabel(entry) }}</span>
      </li>
    </ul>
    <article v-if="active && active.id!==selectedId" class="reference-detail">
      <h4>{{ active.draft.title }}</h4>
      <p v-if="active.kind==='memo'" class="note">{{ t('readerRefPrivateMemo') }}</p>
      <p v-else class="note">{{ active.published ? t('readerRefHasSnapshot') : t('studioUnpublished') }}{{ t('readerRefDraft') }}</p>
      <p v-if="parentLabel(active)" class="note">{{ parentLabel(active) }}</p>
      <dl v-if="active.kind==='event'||active.kind==='periodization'" class="reference-sections">
        <div v-if="active.kind==='periodization'"><dt>{{ t('studioPeriodRelativeYears') }}</dt><dd>{{ activeYears.offset ?? t('readerRefYearUnavailable') }}</dd></div>
        <template v-else>
          <div><dt>{{ t('readerRelativeYear') }}</dt><dd>{{ activeYears.local ?? t('readerRefYearUnavailable') }}</dd></div>
          <div><dt>{{ t('readerCommonYear') }}</dt><dd>{{ activeYears.common ?? t('readerRefYearUnavailable') }}</dd></div>
        </template>
      </dl>
      <p class="reference-body">{{ active.draft.body || t('readerRefEmptyBody') }}</p>
      <WordMeaningsReader v-if="activeNode?.kind==='word'" :serialized="JSON.stringify(draftMeanings(activeNode))" :link-words="false" />
      <LanguageStructureReader v-if="activeNode?.kind==='language'" :characters="activeNode.draft.details.characters" :word-classes="activeNode.draft.details.wordClasses" />
      <dl v-if="activeSections.length" class="reference-sections">
        <div v-for="section in activeSections" :key="section.id">
          <dt>{{ section.draft.title }}</dt>
          <dd>{{ section.draft.body || t('readerRefEmptySection') }}</dd>
        </div>
      </dl>
    </article>
    </details>
  </section>
</template>
<style scoped>
.author-reference { border:1px solid var(--color-border-base);border-radius:var(--radius-panel);padding:1rem;margin:1.5rem 0;min-width:0; }
.reference-filters { display:flex;gap:.75rem;flex-wrap:wrap; }
.reference-filters label { flex:1 1 9rem;font-weight:normal; }
.reference-filters input,.reference-filters select { display:block;width:100%;min-width:0;margin-top:.35rem; }
.reference-list { list-style:none;padding:0;max-height:16rem;overflow:auto;display:flex;gap:.4rem;flex-wrap:wrap; }
.reference-list li { min-width:0;max-width:100%; }
.reference-list button { font-size:var(--font-size-s);max-width:100%;overflow-wrap:anywhere; }
.reference-parent { display:block;overflow-wrap:anywhere; }
.author-reference summary { cursor:pointer;font-weight:650;overflow-wrap:anywhere; }
.reference-list button[aria-pressed=true] { outline:2px solid var(--color-concept-main); }
.reference-detail { margin-top:1rem;padding:.75rem;background:var(--color-background-base); }
.reference-body { white-space:pre-wrap;overflow-wrap:anywhere;max-height:16rem;overflow:auto; }
.reference-sections { margin:1rem 0 0;max-height:20rem;overflow-y:auto; }
.reference-sections > div { border-top:1px solid var(--color-border-base);padding:.6rem 0; }
.reference-sections dt { font-weight:700; }
.reference-sections dd { white-space:pre-wrap;overflow-wrap:anywhere;margin:.3rem 0 0; }
</style>
