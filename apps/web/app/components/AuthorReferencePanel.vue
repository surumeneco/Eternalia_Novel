<script setup lang="ts">
import type { AuthorReferenceKind, AuthorReferenceSummary, AuthorReferenceDetail, MaterialReferenceFilter } from '@eternalia/contracts';
import { compareAuthorReferences, materialReferenceKinds } from '@eternalia/contracts';
import { numberedTitle } from '~/composables/useAdminTitles';
const { t,language } = useUiLocale();
const props=defineProps<{seriesId:string;selectedId:string}>();
const query=ref('');
const expanded=ref(false);
const panel=ref<HTMLDialogElement|null>(null),pane=ref<HTMLElement|null>(null);
const narrow=ref(true);
let viewport:MediaQueryList|undefined;
type EditorPosition = {
  field: HTMLInputElement | HTMLTextAreaElement;
  start:number|null; end:number|null; direction:'forward'|'backward'|'none'|null;
  top:number; left:number;
};
let origin:HTMLElement|null=null;
let scroll=0, resultOffset=0, lastChosen:string|null=null;
let start:{x:number;y:number;position:EditorPosition|null}|null=null;
let pointerPosition:EditorPosition|null=null;
let restorePosition:EditorPosition|null=null;
let composing=false;
function captureEditor():EditorPosition|null {
  const field=document.activeElement;
  if(!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) || !field.closest('.studio-editor'))return null;
  return {field,start:field.selectionStart,end:field.selectionEnd,direction:field.selectionDirection,
    top:field.scrollTop,left:field.scrollLeft};
}
async function openPanel(position:EditorPosition|null) {
  if(!narrow.value||expanded.value)return;
  restorePosition=position?.field.isConnected ? position : null;
  origin=restorePosition?.field ?? document.activeElement as HTMLElement;
  pointerPosition=null;
  scroll=window.scrollY;
  expanded.value=true;
  await nextTick();
  if(!mounted||!narrow.value||!expanded.value)return;
  panel.value?.showModal();
  if(!entries.value.length)scheduleSearch();
}
function closePanel(){
  if(!expanded.value||!narrow.value)return;
  panel.value?.close?.();expanded.value=false;
  if(origin?.isConnected)origin.focus({preventScroll:true});
  const saved=restorePosition;
  origin=null;restorePosition=null;
  if(saved?.field.isConnected){
    const {field,start,end,direction,top,left}=saved;
    if(start!==null && end!==null && field.selectionStart!==null)field.setSelectionRange(start,end,direction??'none');
    field.scrollTop=top;
    field.scrollLeft=left;
  }
  window.scrollTo({top:scroll,behavior:'instant'});
}
function escapeSearch(event:KeyboardEvent) {
  if(!narrow.value || !expanded.value || composing || event.isComposing || event.keyCode===229)return;
  // The native search control otherwise clears its value on the first Escape.
  event.preventDefault();
  event.stopPropagation();
  closePanel();
}
function layout(){
  const compact=viewport?.matches??true;
  pointerPosition=null;restorePosition=null;start=null;origin=null;composing=false;
  if(panel.value?.open)panel.value.close();
  narrow.value=compact;expanded.value=!compact;
  if(!compact){if(!entries.value.length)scheduleSearch();}
}
function begin(e:TouchEvent){
  const t=e.touches[0];
  start=null;
  if(!t||!narrow.value||e.touches.length!==1||(!expanded.value&&t.clientX<window.innerWidth-42))return;
  start={x:t.clientX,y:t.clientY,position:expanded.value?null:captureEditor()};
}
function cancelTouch(){start=null;pointerPosition=null;}
function end(e:TouchEvent){
  const t=e.changedTouches[0],from=start;start=null;
  if(!from||!t||e.touches.length)return;
  const dx=t.clientX-from.x,dy=t.clientY-from.y;
  if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.6)return;
  if(dx<0)void openPanel(from.position);else closePanel();
}
function backdrop(e:MouseEvent){
  const r=panel.value?.getBoundingClientRect();
  if(narrow.value && r && e.clientX<r.left)closePanel();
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
const entryTitle=(entry:AuthorReferenceSummary)=>numberedTitle(entry.title,entry.position);
const parentTitle=(entry:AuthorReferenceSummary)=>numberedTitle(entry.parentLabel,entry.parentPosition);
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
async function choose(entry:AuthorReferenceSummary,event:MouseEvent){
  lastChosen=entryKey(entry);
  resultOffset=pane.value?.scrollTop??0;
  highlightedKey.value=entryKey(entry);
  await nextTick();
  pane.value?.scrollTo({top:0,behavior:'instant'});
  pane.value?.querySelector('button')?.focus({preventScroll:true});
}
async function backToResults(){
  highlightedKey.value='';await nextTick();
  if(pane.value)pane.value.scrollTop=resultOffset;
  Array.from(pane.value?.querySelectorAll<HTMLButtonElement>('[data-reference]')??[])
    .find(button=>button.dataset.reference===lastChosen)?.focus({preventScroll:true});
}
watch([()=>props.seriesId,()=>props.selectedId],()=>{highlightedKey.value='';scheduleSearch()},{flush:'sync'});
watch([query,kindFilter],scheduleSearch,{flush:'sync'});
watch(active,()=>void loadDetail(),{flush:'sync'});
onMounted(()=>{
  mounted=true;
  viewport=window.matchMedia('(max-width: 60rem)');
  viewport.addEventListener('change',layout);layout();
  window.addEventListener('touchstart',begin,{passive:true});
  window.addEventListener('touchend',end,{passive:true});
  window.addEventListener('touchcancel',cancelTouch);
});
onBeforeUnmount(()=>{
  viewport?.removeEventListener('change',layout);
  window.removeEventListener('touchstart',begin);window.removeEventListener('touchend',end);
  window.removeEventListener('touchcancel',cancelTouch);
  panel.value?.close?.();
});
onBeforeUnmount(()=>{mounted=false;clearTimeout(timer);generation++;detailGeneration++});
const privateMemo=computed(()=>t('readerRefPrivateMemo').split('{state}'));
const labels=computed<Record<AuthorReferenceKind,string>>(()=>({tip:t('readerKindTip'),language:t('readerKindLanguage'),word:t('readerKindWord'),grammar:t('readerKindGrammar'),periodization:t('readerKindPeriodization'),event:t('readerKindEvent'),memo:t('studioMemos')}));
</script>

<template>
  <section class="author-reference" :aria-label="t('readerRefAria')">
    <ActionButton v-if="narrow" variant="solid" tone="bright" icon class="reference-trigger"
      :aria-label="t('readerRefTitle')" aria-haspopup="dialog" @pointerdown="pointerPosition=captureEditor()" @click="openPanel($event.detail ? pointerPosition : null)"><i class="bi bi-search" aria-hidden="true" /></ActionButton>
    <component :is="narrow?'dialog':'aside'" ref="panel" class="reference-pane"  :aria-label="t('readerRefTitle')" @cancel.prevent="!composing && closePanel()" @click="backdrop">
      <header><h3>{{ t('readerRefTitle') }}</h3>
        <ActionButton v-if="narrow" icon class="reference-close" @click="closePanel" :aria-label="language==='en'?'Close':'閉じる'"><i class="bi bi-x-lg" aria-hidden="true" /></ActionButton>
      </header>
    <div class="reference-content" ref="pane">
    <ActionButton v-if="active" class="reference-back" @click="backToResults"><i class="bi bi-arrow-left" aria-hidden="true" />{{ language==='en'?'Back to results':'候補に戻る' }}</ActionButton>
    <div v-show="!active">
    <div class="reference-filters">
      <label>{{ t('searchQueryLabel') }}
        <span class="reference-query"><i class="bi bi-search" aria-hidden="true" /><input v-model="query" type="search" :placeholder="t('readerRefSearchPlaceholder')"
          @compositionstart="composing=true" @compositionend="composing=false" @keydown.esc="escapeSearch" /></span>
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
      {{ t('studioLibraryLoadError') }} <ActionButton variant="solid" @click="fetchGroup('materials',generation)">{{ t('retry') }}</ActionButton>
    </p>
    <p v-if="memoStatus==='failed'" class="error-text" role="alert">
      {{ t('memoLoadError') }} <ActionButton variant="solid" @click="fetchGroup('memo',generation)">{{ t('retry') }}</ActionButton>
    </p>
    <p v-if="resultsReady && !entries.length" class="note">{{ t('readerRefNone') }}</p>
    <p v-else-if="resultsReady" class="reference-count note" role="status">{{ t('readerRefCount') }} <span>{{ entries.length }} / {{ materialTotal + memoTotal }}</span></p>
    <ul v-if="entries.length" class="reference-list">
      <li v-for="entry in entries" :key="entryKey(entry)">
        <ActionButton :data-reference="entryKey(entry)" :aria-pressed="highlightedKey===entryKey(entry)"
          :aria-label="labels[entry.kind]+'：'+entryTitle(entry)+(entry.parentLabel?' - '+parentTitle(entry):'')"
          @click="choose(entry,$event)">
          {{ labels[entry.kind] }}：{{ entryTitle(entry) }}
        <span v-if="entry.parentLabel" class="note reference-parent">{{ parentTitle(entry) }}</span></ActionButton>
      </li>
    </ul>
    <ActionButton v-if="hasMore" class="reference-more" :disabled="!resultsReady" @click="loadMore">{{ t('readerRefMore') }}</ActionButton>
    </div>
    <p v-if="active&&detailStatus==='loading'" role="status">{{ t('loading') }}</p>
    <p v-else-if="active&&detailStatus==='failed'" class="error-text" role="alert">
      {{ t('studioLibraryLoadError') }} <ActionButton variant="solid" @click="loadDetail">{{ t('retry') }}</ActionButton>
    </p>
    <p v-else-if="active&&detailStatus==='ready'&&!detail" class="note">{{ t('apiErrorNotFound') }}</p>
    <article v-if="active&&detail&&entryKey(detail)===entryKey(active)" class="reference-detail">
      <h4>{{ detail.title===active.title ? entryTitle(active) : detail.title }}</h4>
      <p v-if="detail.kind==='memo'" class="note">{{ privateMemo[0] }}<PublicationStatus value="private">{{ t('readerRefMemoState') }}</PublicationStatus>{{ privateMemo[1] }}</p>
      <p v-else class="note">{{ t('readerRefDraft') }}</p>
      <p v-if="detail.parentLabel" class="note">{{ detail.parentLabel===active.parentLabel ? parentTitle(active) : detail.parentLabel }}</p>
      <dl v-if="detail.years" class="reference-sections">
        <div v-if="detail.kind==='periodization'"><dt>{{ detail.years.baseTitle }} - {{ t('readerTimelineBaseYear') }} ({{ t('readerPeriodZeroLabel') }})</dt><dd>{{ detail.years.offset ?? t('readerRefYearUnavailable') }}</dd></div>
        <template v-else>
          <div><dt>{{ t('readerRelativeYear') }}</dt><dd>{{ detail.years.local ?? t('readerRefYearUnavailable') }}</dd></div>
          <div><dt>{{ detail.years.baseTitle }} - {{ t('readerTimelineBaseYear') }}</dt><dd>{{ detail.years.common ?? t('readerRefYearUnavailable') }}</dd></div>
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
    </component>
  </section>
</template>
<style scoped>
.author-reference {min-width:0;z-index:4;}
.reference-trigger {position:fixed;right:1rem;bottom:calc(1rem + env(safe-area-inset-bottom));z-index:5;}
.author-reference .reference-pane {padding:.7rem;overflow:hidden;color:var(--color-text-base);background:var(--color-background-base);border:1px solid var(--color-border-base);}
.author-reference .reference-pane:is(aside,[open]) {display:flex;flex-direction:column;position:sticky;top:calc(var(--header-height, 4rem) + 1rem);width:100%;max-width:100%;height:calc(100dvh - var(--header-height, 4rem) - 2rem);max-height:none;margin:0;}
.author-reference header {display:flex;align-items:center;justify-content:space-between;gap:.5rem;}
.author-reference h3 {margin:.4rem 0;}
.reference-content {min-height:0;overflow:auto;overscroll-behavior:contain;}
@media(max-width:60rem){
  .author-reference .reference-pane[open] {position:fixed;inset:0 0 0 auto;width:min(92vw,27rem);height:100dvh;}
  dialog::backdrop {background:var(--color-backdrop);}
}
.reference-query { display:flex;align-items:center;gap:var(--space-action-gap); }
.reference-query input { min-inline-size:0; }
.reference-filters { display:flex;gap:var(--space-field-group-gap);flex-wrap:wrap; }
.reference-filters label { min-width:0;flex:1 1 9rem;font-weight:normal; }
.reference-list { list-style:none;padding:0;display:flex;gap:.4rem;flex-wrap:wrap; }
.reference-list li { min-width:0;max-width:100%; }
.reference-list button { display:grid;text-align:start;font-size:var(--font-size-s);max-width:100%;overflow-wrap:anywhere; }
.reference-parent { display:block;overflow-wrap:anywhere; }
.author-reference summary { cursor:pointer;font-weight:650;overflow-wrap:anywhere; }
.reference-list button[aria-pressed=true] { box-shadow:inset 4px 0 var(--color-concept-main); }
.reference-detail { margin-top:1rem;padding:.75rem;background:var(--color-background-base); }
.reference-body { white-space:pre-wrap;overflow-wrap:anywhere; }
.reference-sections { margin:1rem 0 0; }
.reference-sections > div { border-top:1px solid var(--color-border-base);padding:.6rem 0; }
.reference-sections dt { font-weight:700; }
.reference-sections dd { white-space:pre-wrap;overflow-wrap:anywhere;margin:.3rem 0 0; }
</style>
