<script setup lang="ts">
import type { AuthorReferenceKind, AuthorReferenceSummary, AuthorReferenceDetail, MaterialReferenceFilter } from '@eternalia/contracts';
import { compareAuthorReferences, materialReferenceKinds } from '@eternalia/contracts';
const { t } = useUiLocale();
const props=defineProps<{seriesId:string;selectedId:string}>();
const query=ref('');
const expanded=ref(false);
function toggle(event:Event) {
  expanded.value=(event.currentTarget as HTMLDetailsElement).open;
  if (expanded.value) scheduleSearch();
  else {
    clearTimeout(timer);
    generation++;
    detailGeneration++;
  }
}
const referenceKinds=[...materialReferenceKinds,'memo'] as const;
const kindFilter=ref<'all'|AuthorReferenceKind>('all');
const highlightedKey=ref('');
const materialEntries=ref<AuthorReferenceSummary[]>([]);
const memoEntries=ref<AuthorReferenceSummary[]>([]);
const materialTotal=ref(0),memoTotal=ref(0);
const materialOffset=ref(0),memoOffset=ref(0);
type LoadStatus='idle'|'loading'|'ready'|'failed';
const materialStatus=ref<LoadStatus>('idle'),memoStatus=ref<LoadStatus>('idle'),detailStatus=ref<LoadStatus>('idle');
const detail=ref<AuthorReferenceDetail|null>(null);
const root=computed(()=>'/api/admin/series/'+encodeURIComponent(props.seriesId)+'/references');
const wantsMaterials=computed(()=>kindFilter.value!=='memo');
const wantsMemos=computed(()=>kindFilter.value==='all'||kindFilter.value==='memo');
const entryKey=(entry:AuthorReferenceSummary)=>entry.kind+':'+entry.id;
const entries=computed(()=>[...materialEntries.value,...memoEntries.value].sort(compareAuthorReferences));
const resultsReady=computed(()=>(!wantsMaterials.value||materialStatus.value==='ready')&&(!wantsMemos.value||memoStatus.value==='ready'));
const hasMore=computed(()=>materialOffset.value<materialTotal.value||memoOffset.value<memoTotal.value);
const active=computed(()=>entries.value.find(entry=>entryKey(entry)===highlightedKey.value)??null);
let generation=0,detailGeneration=0,mounted=false,timer:ReturnType<typeof setTimeout>|undefined;
async function fetchGroup(group:'materials'|'memo',request:number){
  const scope=props.seriesId,kind=group==='memo'?'memo':kindFilter.value==='all'?'materials':kindFilter.value as MaterialReferenceFilter;
  const rows=group==='memo'?memoEntries:materialEntries,status=group==='memo'?memoStatus:materialStatus;
  const total=group==='memo'?memoTotal:materialTotal,offset=group==='memo'?memoOffset:materialOffset;
  status.value='loading';
  try{
    const response=await $fetch.raw<AuthorReferenceSummary[]>(root.value,{query:{kind,q:query.value,excludeId:props.selectedId,offset:offset.value}});
    if(!mounted||request!==generation||scope!==props.seriesId)return;
    const result=response._data,count=response.headers.get('X-Total-Count');
    if(!Array.isArray(result)||count===null||!/^\d+$/.test(count))throw new Error('Incomplete reference page');
    const seen=new Set(rows.value.map(entryKey));
    rows.value=[...rows.value,...result.filter(entry=>!seen.has(entryKey(entry)))];
    offset.value+=result.length;
    total.value=Number(count);
    status.value='ready';
  }catch{
    if(mounted&&request===generation&&scope===props.seriesId)status.value='failed';
  }
}
function loadMore(){
  if(!expanded.value||!resultsReady.value)return;
  if(materialOffset.value<materialTotal.value)void fetchGroup('materials',generation);
  if(memoOffset.value<memoTotal.value)void fetchGroup('memo',generation);
}
function scheduleSearch(){
  if(!mounted||!expanded.value)return;
  clearTimeout(timer);const request=++generation;
  materialEntries.value=[];memoEntries.value=[];
  materialOffset.value=0;memoOffset.value=0;materialTotal.value=0;memoTotal.value=0;
  materialStatus.value=props.seriesId&&wantsMaterials.value?'loading':'idle';
  memoStatus.value=props.seriesId&&wantsMemos.value?'loading':'idle';
  if(!props.seriesId)return;
  timer=setTimeout(()=>{
    if(!mounted||request!==generation)return;
    if(wantsMaterials.value)void fetchGroup('materials',request);
    if(wantsMemos.value)void fetchGroup('memo',request);
  },120);
}
async function loadDetail(){
  const selected=active.value,scope=props.seriesId,request=++detailGeneration;
  detail.value=null;detailStatus.value=selected?'loading':'idle';
  if(!selected||!mounted||!scope)return;
  try{
    const response=await $fetch<{entry:AuthorReferenceDetail|null}>(root.value+'/'+selected.kind+'/'+encodeURIComponent(selected.id));
    if(!mounted||request!==detailGeneration||scope!==props.seriesId||entryKey(selected)!==highlightedKey.value)return;
    const entry=response.entry;
    detail.value=entry&&entryKey(entry)===entryKey(selected)?entry:null;
    detailStatus.value='ready';
  }catch{
    if(mounted&&request===detailGeneration&&scope===props.seriesId)detailStatus.value='failed';
  }
}
function choose(entry:AuthorReferenceSummary){const key=entryKey(entry);highlightedKey.value=highlightedKey.value===key?'':key}
watch([()=>props.seriesId,()=>props.selectedId],()=>{highlightedKey.value='';scheduleSearch()},{flush:'sync'});
watch([query,kindFilter],scheduleSearch,{flush:'sync'});
watch(active,()=>void loadDetail(),{flush:'sync'});
onMounted(()=>{mounted=true;scheduleSearch()});
onBeforeUnmount(()=>{mounted=false;clearTimeout(timer);generation++;detailGeneration++});
const labels=computed<Record<AuthorReferenceKind,string>>(()=>({tip:t('readerKindTip'),language:t('readerKindLanguage'),word:t('readerKindWord'),grammar:t('readerKindGrammar'),periodization:t('readerKindPeriodization'),event:t('readerKindEvent'),memo:t('studioMemos')}));
</script>

<template>
  <section class="author-reference" :aria-label="t('readerRefAria')">
    <details @toggle="toggle">
    <summary>{{ t('readerRefTitle') }}</summary>
    <div class="reference-content">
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
    <p v-if="materialStatus==='loading'||memoStatus==='loading'" role="status">{{ t('loading') }}</p>
    <p v-if="materialStatus==='failed'" class="error-text" role="alert">
      {{ t('studioLibraryLoadError') }} <button type="button" class="inline-action action-primary" @click="fetchGroup('materials',generation)">{{ t('retry') }}</button>
    </p>
    <p v-if="memoStatus==='failed'" class="error-text" role="alert">
      {{ t('memoLoadError') }} <button type="button" class="inline-action action-primary" @click="fetchGroup('memo',generation)">{{ t('retry') }}</button>
    </p>
    <p v-if="resultsReady && !entries.length" class="note">{{ t('readerRefNone') }}</p>
    <p v-else-if="resultsReady" class="reference-count note" role="status">{{ t('readerRefCount') }} <span>{{ entries.length }} / {{ materialTotal + memoTotal }}</span></p>
    <ul v-if="entries.length" class="reference-list">
      <li v-for="entry in entries" :key="entryKey(entry)">
        <button type="button" class="inline-action" :aria-pressed="highlightedKey===entryKey(entry)"
          :aria-describedby="entry.parentLabel?'reference-parent-'+entry.kind+'-'+entry.id:undefined"
          @click="choose(entry)">
          {{ labels[entry.kind] }}：{{ entry.title }}
        </button>
        <span v-if="entry.parentLabel" :id="'reference-parent-'+entry.kind+'-'+entry.id" class="note reference-parent">{{ entry.parentLabel }}</span>
      </li>
    </ul>
    <button v-if="hasMore" type="button" class="reference-more inline-action" :disabled="!resultsReady" @click="loadMore">{{ t('readerRefMore') }}</button>
    <p v-if="active&&detailStatus==='loading'" role="status">{{ t('loading') }}</p>
    <p v-else-if="active&&detailStatus==='failed'" class="error-text" role="alert">
      {{ t('studioLibraryLoadError') }} <button type="button" class="inline-action action-primary" @click="loadDetail">{{ t('retry') }}</button>
    </p>
    <p v-else-if="active&&detailStatus==='ready'&&!detail" class="note">{{ t('apiErrorNotFound') }}</p>
    <article v-if="active&&detail&&entryKey(detail)===entryKey(active)" class="reference-detail">
      <h4>{{ detail.title }}</h4>
      <p v-if="detail.kind==='memo'" class="note">{{ t('readerRefPrivateMemo') }}</p>
      <p v-else class="note">{{ detail.hasSnapshot ? t('readerRefHasSnapshot') : t('studioUnpublished') }}{{ t('readerRefDraft') }}</p>
      <p v-if="detail.parentLabel" class="note">{{ detail.parentLabel }}</p>
      <dl v-if="detail.years" class="reference-sections">
        <div v-if="detail.kind==='periodization'"><dt>{{ detail.years.baseTitle }} — {{ t('readerTimelineBaseYear') }} ({{ t('readerPeriodZeroLabel') }})</dt><dd>{{ detail.years.offset ?? t('readerRefYearUnavailable') }}</dd></div>
        <template v-else>
          <div><dt>{{ t('readerRelativeYear') }}</dt><dd>{{ detail.years.local ?? t('readerRefYearUnavailable') }}</dd></div>
          <div><dt>{{ detail.years.baseTitle }} — {{ t('readerTimelineBaseYear') }}</dt><dd>{{ detail.years.common ?? t('readerRefYearUnavailable') }}</dd></div>
        </template>
      </dl>
      <p v-if="detail.kind!=='word'" class="reference-body"><RubyText v-if="detail.kind!=='memo' && detail.body" :source="detail.body" /><template v-else>{{ detail.body || t('readerRefEmptyBody') }}</template></p>
      <WordMeaningsReader v-if="detail.kind==='word'" :serialized="JSON.stringify(detail.meanings??[])" :link-words="false" />
      <LanguageStructureReader v-if="detail.kind==='language'" :characters="detail.characters" :word-classes="detail.wordClasses" />
      <dl v-if="detail.sections?.length" class="reference-sections">
        <div v-for="(section,index) in detail.sections" :key="index">
          <dt>{{ section.title }}</dt>
          <dd><RubyText v-if="section.body" :source="section.body" /><template v-else>{{ t('readerRefEmptySection') }}</template></dd>
        </div>
      </dl>
    </article>
    </div>
    </details>
  </section>
</template>
<style scoped>
.author-reference {
  position:sticky;top:.25rem;z-index:3;min-width:0;margin-block-end:1rem;
  background:var(--color-background-base);border:1px solid var(--color-border-base);border-radius:var(--radius-panel);
}
.author-reference summary { padding:.7rem; }
.reference-content { padding:0 .7rem .7rem;max-height:35dvh;overflow:auto;overscroll-behavior:contain; }
@container (min-width:47rem) {
  .author-reference details[open] {
    position:sticky;top:1rem;background:var(--color-background-base);
    border:1px solid var(--color-border-base);border-radius:var(--radius-panel);
  }
  .reference-content { max-height:calc(100dvh - 7rem); }
}
.reference-filters { display:flex;gap:var(--space-field-group-gap);flex-wrap:wrap; }
.reference-filters label { min-width:0;flex:1 1 9rem;font-weight:normal; }
.reference-list { list-style:none;padding:0;max-height:16rem;overflow:auto;display:flex;gap:.4rem;flex-wrap:wrap; }
.reference-list li { min-width:0;max-width:100%; }
.reference-list button { font-size:var(--font-size-s);max-width:100%;overflow-wrap:anywhere; }
.reference-parent { display:block;overflow-wrap:anywhere; }
.author-reference summary { cursor:pointer;font-weight:650;overflow-wrap:anywhere; }
.reference-list button[aria-pressed=true] { box-shadow:inset 4px 0 var(--color-concept-main); }
.reference-detail { margin-top:1rem;padding:.75rem;background:var(--color-background-base); }
.reference-body { white-space:pre-wrap;overflow-wrap:anywhere;max-height:16rem;overflow:auto; }
.reference-sections { margin:1rem 0 0;max-height:20rem;overflow-y:auto; }
.reference-sections > div { border-top:1px solid var(--color-border-base);padding:.6rem 0; }
.reference-sections dt { font-weight:700; }
.reference-sections dd { white-space:pre-wrap;overflow-wrap:anywhere;margin:.3rem 0 0; }
</style>
