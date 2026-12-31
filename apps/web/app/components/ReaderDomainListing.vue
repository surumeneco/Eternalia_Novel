<script setup lang="ts">
const {readerRoot,includePrivate}=useReaderScope();
import type { ReaderScreenNode, ReaderKind } from '~/types/reader';
import { parseTipTags, publicChildSummaries } from '@eternalia/contracts';
import { richContentPlainText } from '~/utils/rich-content-tokenizer';
import { createDictionarySpellingComparator, dictionaryCharacters } from '~/utils/dictionary-order';
import { publicAreaRoute, publicNodeRoute, belongsToPublicSeries } from '~/utils/public-node-route';
const props=defineProps<{ seriesId:string; area:'stories'|'settings'|'dictionaries'; parentId?:string }>();
const { t, language }=useUiLocale();
const route=useRoute();
const settingsRoot=computed(()=>props.area==='settings'&&!props.parentId);
const across=computed(()=>settingsRoot.value&&route.query.scope==='tips');
const view=computed(()=>across.value?'setting-tags':props.area);
const { data:tree,pending,error,refresh,clear }=await useReaderFetch<ReaderScreenNode[]>('listing',
  ()=>readerRoot.value+'/series/'+encodeURIComponent(props.seriesId)+'/screen/'+view.value+'/'+encodeURIComponent(props.parentId??props.seriesId));
const {revalidating}=usePublicReaderRevalidation([{clear,refresh}]);
const series=computed(()=>tree.value?.find(n=>n.kind==='series'&&n.id===props.seriesId));
const summaries=computed(()=>publicChildSummaries(tree.value??[]));
function latestRows(id:string){
  const summary=summaries.value.get(id);
  if(!summary?.latestPublication||!summary.latestUpdate)return [];
  const same = summary.latestPublication.id === summary.latestUpdate.id;
  return [
    { node:summary.latestUpdate, label:t('readerLatestUpdate'), highlight:same ? 'both' as const : 'update' as const },
    ...(!same ? [{ node:summary.latestPublication, label:t('readerLatestPublication'), highlight:'publication' as const }] : []),
  ];
}
const byId=computed(()=>new Map((tree.value??[]).map(n=>[n.id,n])));
const current=computed(()=>props.parentId?byId.value.get(props.parentId):series.value);
const expectedKind=computed<ReaderKind>(()=>props.area==='stories'?'volume':props.area==='settings'?'category':'language');
const valid=computed(()=>!!series.value&&(!props.parentId||!!current.value&&
  belongsToPublicSeries(tree.value??[],props.parentId,props.seriesId,
    props.area==='stories'?(current.value.kind==='volume'?'volume':'part'):expectedKind.value))&&
  (!props.parentId||props.area==='stories'||current.value?.kind===expectedKind.value)&&
  route.path===(!props.parentId?publicAreaRoute(props.seriesId,props.area):publicNodeRoute(tree.value??[],props.parentId)));
const unavailable=computed(()=>isPublicUnavailable(error.value)||(!error.value&&!valid.value));
if (import.meta.server) usePublicDocumentStatus(unavailable.value, error.value);
const hasContent=computed(()=>!error.value&&!pending.value&&!revalidating.value&&valid.value);
const childKind=computed<ReaderKind>(()=>across.value?'tip':!props.parentId?expectedKind.value:props.area==='stories'?
  current.value?.kind==='volume'?'part':'chapter':props.area==='settings'?'tip':'word');
const rootCreateLabel=computed(()=>props.area==='stories'?t('studioNewVolume'):props.area==='settings'?t('studioNewCategory'):t('studioNewLanguage'));
const childCreateLabel=computed(()=>{
  switch(childKind.value){
    case 'part':return t('studioNewPart');
    case 'chapter':return t('studioNewChapter');
    case 'word':return t('studioNewWord');
    default:return null;
  }
});
const categories=computed(()=>new Map((tree.value??[]).filter(n=>n.kind==='category'&&n.parentId===props.seriesId)
  .map(n=>[n.id,n.content.title])));
const entries=computed(()=>{
  if(across.value)return (tree.value??[]).filter(n=>n.kind==='tip'&&n.parentId&&categories.value.has(n.parentId));
  const children=(tree.value??[]).filter(n=>n.parentId===(props.parentId??props.seriesId)&&n.kind===childKind.value);
  if(childKind.value==='word'){
    const compare=createDictionarySpellingComparator(dictionaryCharacters(current.value?.content.details.characters));
    return children.sort(compare);
  }
  return children.sort((a,b)=>a.order-b.order||a.content.title.localeCompare(b.content.title,'ja'));
});
const router=useRouter();
const filterPath=computed(()=>{
  if(across.value)return publicAreaRoute(props.seriesId,'settings');
  if(!props.parentId||props.area==='stories')return null;
  return publicAreaRoute(props.seriesId,props.area)+'/'+encodeURIComponent(props.parentId);
});
function inScope(location:Pick<typeof route,'path'|'query'>){
  return filterPath.value===location.path&&(!settingsRoot.value||location.query.scope==='tips');
}
const defaultOrder='title';
function readFilters(values:typeof route.query){
  const settings=props.area==='settings';
  const order=values.sort;
  return {
    query:typeof values.q==='string'?values.q:'',
    speech:!settings&&typeof values.pos==='string'?values.pos:'',
    tag:settings&&typeof values.tag==='string'?values.tag:'',
    order:settings&&(order==='title'||order==='title-desc')?order:defaultOrder,
    nameOnly:settings&&!across.value&&values.field==='name',
  };
}
const initial=readFilters(inScope(route)?route.query:{});
const query=ref(initial.query),speech=ref(initial.speech);
const selectedTag=ref(initial.tag),tipOrder=ref<string>(initial.order),nameOnly=ref(initial.nameOnly);
let pendingReplace:object|null=null;
let restoringFilters=false;
function restoreFilters(filters:ReturnType<typeof readFilters>){
  restoringFilters=true;
  try{
    query.value=filters.query;speech.value=filters.speech;selectedTag.value=filters.tag;
    tipOrder.value=filters.order;nameOnly.value=filters.nameOnly;
  }finally{restoringFilters=false;}
}
watch(()=>[props.seriesId,props.area,props.parentId,across.value],()=>{
  pendingReplace=null;
  const current=router.currentRoute.value;
  restoreFilters(readFilters(inScope(current)?current.query:{}));
});
// Replacing the current history entry keeps the latest filters when returning from a detail.
watch(()=>router.currentRoute.value,(next,previous)=>{
  if(!inScope(next))return;
  if(pendingReplace&&next.path===previous.path)return;
  restoreFilters(readFilters(next.query));
},{flush:'sync'});
watch([query,speech,selectedTag,tipOrder,nameOnly],()=>{
  if(restoringFilters)return;
  const current=router.currentRoute.value;
  if(!inScope(current))return;
  const prior=readFilters(current.query);
  if(!pendingReplace&&prior.query===query.value&&prior.speech===speech.value&&prior.tag===selectedTag.value&&
    prior.order===tipOrder.value&&prior.nameOnly===nameOnly.value)return;
  const request={};pendingReplace=request;
  const filters=props.area==='settings'?{tag:selectedTag.value||undefined,field:nameOnly.value?'name':undefined,
    sort:tipOrder.value!==defaultOrder?tipOrder.value:undefined}:{pos:speech.value||undefined};
  void router.replace({path:current.path,hash:current.hash,query:{...current.query,q:query.value||undefined,...filters}}).then(()=>{
    if(pendingReplace!==request)return;
    pendingReplace=null;
    const actual=router.currentRoute.value;
    if(inScope(actual))restoreFilters(readFilters(actual.query));
  });
},{flush:'sync'});
function tipTags(node:ReaderScreenNode):string[]{
  try{return parseTipTags(node.content.details.tags??'[]');}catch{return [];}
}
const tags=computed(()=>[...new Set(entries.value.flatMap(tipTags))].sort((a,b)=>a.localeCompare(b,'ja')));
type PublicWordMeaning = { partOfSpeech?: string; definition?: string };
function wordMeanings(node: ReaderScreenNode): PublicWordMeaning[] {
  if (node.kind !== 'word') return [];
  try {
    const value: unknown = JSON.parse(node.content.details.meanings ?? '[]');
    return Array.isArray(value) ? value.filter((entry): entry is PublicWordMeaning =>
      !!entry && typeof entry === 'object' &&
      (typeof (entry as PublicWordMeaning).definition === 'string' || typeof (entry as PublicWordMeaning).partOfSpeech === 'string')) : [];
  } catch { return []; }
}
function speechClasses(node: ReaderScreenNode): string[] {
  return [...new Set(wordMeanings(node).map(meaning => meaning.partOfSpeech).filter(
    (value): value is string => typeof value === 'string' && value.length > 0,
  ))];
}
const classes=computed(()=>[...new Set(entries.value.flatMap(speechClasses))].sort((a,b)=>a.localeCompare(b,'ja')));
function includesText(value:string,needle:string){ return value.toLocaleLowerCase().includes(needle); }
function matchingMeanings(node:ReaderScreenNode,needle:string){
  const eligible=wordMeanings(node).filter(m=>!speech.value||m.partOfSpeech===speech.value);
  return !needle||includesText(node.content.title,needle)?eligible:eligible.filter(m=>includesText(m.definition??'',needle));
}
function itemSummary(node:ReaderScreenNode){
  if(node.kind==='word'){
    const all=matchingMeanings(node,query.value.trim().toLocaleLowerCase());
    if(!all.length)return t('readerMeaningUnregistered');
    return all.map(m=>(m.partOfSpeech?'['+m.partOfSpeech+'] ':'')+richContentPlainText(m.definition??'')).join('\n');
  }
  const description=richContentPlainText(node.content.body??'');
  const usagePeriod=node.kind==='language'?node.content.details.usagePeriod:'';
  const category=across.value&&node.parentId?categories.value.get(node.parentId):'';
  return [category,usagePeriod?t('languageUsagePeriod')+'：'+usagePeriod:'',description].filter(Boolean).join('\n');
}
const hasFilters=computed(()=>!!query.value.trim()||!!speech.value||!!selectedTag.value||nameOnly.value||tipOrder.value!==defaultOrder);
const showsFilters=computed(()=>childKind.value==='word'||childKind.value==='tip');
function clearFilters(){query.value='';speech.value='';selectedTag.value='';tipOrder.value=defaultOrder;nameOnly.value=false;}
const filtered=computed(()=>{
  const q=query.value.trim().toLocaleLowerCase();
  const result=entries.value.filter(node=>{
    if(node.kind==='word'){
      if(!q&&!speech.value)return true;
      if(!speech.value&&includesText(node.content.title,q))return true;
      return matchingMeanings(node,q).length>0;
    }
    if(node.kind==='tip'){
      if(selectedTag.value&&!tipTags(node).includes(selectedTag.value))return false;
      if(!q||includesText(node.content.title,q))return true;
      if(nameOnly.value)return false;
      if(tipTags(node).some(tag=>includesText(tag,q)))return true;
      if(across.value)return false;
      return includesText(node.content.body??'',q)||(tree.value??[]).some(n=>n.kind==='tipSection'&&n.parentId===node.id&&
        (includesText(n.content.title,q)||includesText(n.content.body??'',q)));
    }
    return !q||[node.content.title,node.content.body??'',...wordMeanings(node).map(m=>m.definition??'')]
      .some(s=>s.toLocaleLowerCase().includes(q));
  });
  if(childKind.value==='tip'){
    if(tipOrder.value==='title')result.sort((a,b)=>a.content.title.localeCompare(b.content.title,'ja')||a.id.localeCompare(b.id));
    if(tipOrder.value==='title-desc')result.sort((a,b)=>b.content.title.localeCompare(a.content.title,'ja')||a.id.localeCompare(b.id));
  }
  return result;
});
const emptyMessage=computed(()=>childKind.value==='word'?(entries.value.length&&hasFilters.value?'readerNoWords':'readerNoWordsInLanguage'):
  childKind.value==='tip'?(entries.value.length&&hasFilters.value?'readerNoTipsMatch':across.value?'readerNoPublicInSection':'readerNoTipsInCategory'):
  childKind.value==='volume'?'readerNoVolumes':childKind.value==='chapter'?'readerNoChapters':
  childKind.value==='language'?'readerNoLanguages':childKind.value==='category'?'readerNoCategories':'readerNoPublicInSection');
const parentCrumbs=computed(()=>{
  const chain:{label:string;to?:string}[]=[];
  let cur=current.value;
  const seen=new Set<string>();
  while(cur&&!seen.has(cur.id)){
    seen.add(cur.id);
    chain.unshift({label:cur.content.title,to:publicNodeRoute(tree.value??[],cur.id)??undefined});
    cur=cur.parentId?byId.value.get(cur.parentId):undefined;
  }
  return chain;
});
const breadcrumbItems=computed(()=>{
  const areaLabel=props.area==='stories'?t('stories'):props.area==='settings'?t('tips'):t('dictionaries');
  const parents=parentCrumbs.value;
  return [
    {label:t('home'),to:'/'},
    ...parents.slice(0,1),
    {label:areaLabel,to:props.parentId?publicAreaRoute(props.seriesId,props.area):undefined},
    ...parents.slice(1).map((item,index,rest)=>({
      label:item.label,
      to:index===rest.length-1?undefined:item.to,
    })),
  ];
});
const title=computed(()=>!props.parentId?(props.area==='stories'?t('stories'):props.area==='settings'?t('tips'):t('dictionaries')):current.value?.content.title??'');
const grammar=computed(()=>props.area==='dictionaries'&&props.parentId?
  (tree.value??[]).filter(n=>n.kind==='grammar'&&n.parentId===props.parentId):[]);
const dictionary = computed(() => props.area==='dictionaries' && !!props.parentId);
const showGrammar = computed(() => dictionary.value && grammar.value.length>0 && route.query.view==='grammar');
const wordFilters = computed(() => ({ q:query.value || undefined, pos:speech.value || undefined }));
function itemLink(item:ReaderScreenNode) {
  const path = publicNodeRoute(tree.value??[],item.id);
  if (!path) return '#';
  return item.kind==='word' || item.kind==='grammar' ? {path, query:wordFilters.value} : path;
}

// A link back to the list creates a new history entry, with no saved browser scroll.
// Keep only the last position inside this dictionary and this reader scope.
const wordPosition = useWordPosition();
function rememberWords(to: Pick<typeof route,'path'|'query'>, from: Pick<typeof route,'path'|'query'>) {
  if (!dictionary.value || !inScope(from)) return;
  if (!showGrammar.value && (to.path.startsWith(from.path+'/') || (to.path===from.path && to.query.view==='grammar'))) {
    wordPosition.value = {path:from.path,q:query.value,pos:speech.value,top:window.scrollY};
  }
}
onBeforeRouteLeave(rememberWords);
onBeforeRouteUpdate(rememberWords);
function restoreWords(){
  if (!dictionary.value || !hasContent.value || showGrammar.value) return;
  const saved = wordPosition.value;
  wordPosition.value = null;
  if (!saved || saved.path!==filterPath.value) return;
  // Nuxt applies the route's initial scroll on the first frame after mounting.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (router.currentRoute.value.path===saved.path && !showGrammar.value && hasContent.value &&
        saved.q===query.value && saved.pos===speech.value) {
      window.scrollTo({top:saved.top,behavior:'instant'});
    }
  }));
}
onMounted(restoreWords);
watch([showGrammar,hasContent],restoreWords,{flush:'post'});
</script>
<template>
  <div>
    <TopicPath :items="hasContent?breadcrumbItems:[{label:t('home'),to:'/'}]" />
    <ReaderPanel>
      <ReadingSkeleton v-if="revalidating||pending" :label="t('loading')" />
      <div v-else-if="error||!valid" role="alert">
        <PageTitle :title="t(unavailable?'readerErrorNotPublic':'readerLoadFailure')" />
        <ActionButton v-if="!unavailable" variant="solid" @click="refresh()">{{ t('retry') }}</ActionButton>
      </div>
      <template v-else>
        <PageTitle :title="title">
          <template #actions>
            <AuthorEditLink v-if="parentId && current" :title="current.content.title" :item-id="current.id" :item-kind="current.kind" :series-id="seriesId" />
            <AuthorCreateLink v-if="parentId && childCreateLabel" :kind="childKind" :parent-id="parentId" :series-id="seriesId" :label="title+' - '+childCreateLabel" />
            <AuthorCreateLink v-if="!parentId" :kind="expectedKind" :parent-id="seriesId" :series-id="seriesId" :label="rootCreateLabel" />
            <AuthorCreateLink v-else-if="area==='settings'" kind="tip" :parent-id="parentId" :series-id="seriesId" :label="title+' - '+t('tipAddInCategory')" />
          </template>
        </PageTitle>
        <ActionButton v-if="settingsRoot" class="settings-scope"
          :to="{path:route.path,query:across?{}:{scope:'tips'}}">{{ t(across?'readerCategoryIndex':'readerSettingsAcross') }}</ActionButton>
        <RecentUpdateDates :author-status="current.authorStatus" v-if="parentId&&current" :public-since="current.publicSince" :published-at="current.publishedAt" />
        <RichContent v-if="parentId&&area!=='dictionaries'&&current?.content.body" :source="current.content.body" />
        <nav v-if="dictionary" class="dictionary-views" :aria-label="t('dictionaries')">
          <ActionButton :to="{path:route.path+'/details',query:wordFilters}">{{ t('readerKindLanguage') }} - {{ t('readerDetails') }}</ActionButton>
          <ActionButton v-if="grammar.length" :aria-current="showGrammar?'page':undefined"
            :to="{path:route.path,query:{...route.query,...wordFilters,view:'grammar'}}">{{ t('readerKindGrammar') }}</ActionButton>
          <ActionButton :aria-current="!showGrammar?'page':undefined"
            :to="{path:route.path,query:{...route.query,...wordFilters,view:undefined}}">{{ t('readerKindWord') }}</ActionButton>
        </nav>
        <template v-if="!showGrammar">
        <div v-if="dictionary" class="domain-filters">
          <label>{{ t('readerWordSearch') }}<input v-model="query" type="search" /></label>
          <label>{{ t('readerPartOfSpeechFilter') }}<select v-model="speech">
            <option value="">{{ t('readerAllPartsOfSpeech') }}</option>
            <option v-for="part in classes" :key="part" :value="part">{{ part }}</option>
          </select></label>
        </div>
        <div v-if="childKind==='tip'" class="domain-filters">
          <label>{{ t('readerTipSearch') }}<input v-model="query" type="search" :aria-label="t('readerTipSearch')" :placeholder="t(nameOnly?'readerSettingName':across?'readerSettingNameTag':'readerTipSearchPlaceholder')" /></label>
          <label>{{ t('readerTagFilter') }}<select v-model="selectedTag" :aria-label="t('readerTagFilter')">
            <option value="">{{ t('readerAllTags') }}</option>
            <option v-if="selectedTag&&!tags.includes(selectedTag)" disabled :value="selectedTag">{{ t('readerTagUnavailable') }}</option>
            <option v-for="tag in tags" :key="tag" :value="tag">{{ tag }}</option>
          </select></label>
          <label>{{ t('readerSortFilter') }}<select v-model="tipOrder" :aria-label="t('readerSortFilter')">
            <option value="title">{{ t('readerTitleAscending') }}</option>
            <option value="title-desc">{{ t('readerTitleDescending') }}</option>
          </select></label>
          <label v-if="!across" class="name-only"><input type="checkbox" v-model="nameOnly" />{{ t('readerOnlySettingName') }}</label>
        </div>
        <div v-if="showsFilters" class="domain-results">
          <p class="note" data-result-count aria-live="polite">{{ t('readerResultCount') }}：{{ filtered.length }}</p>
          <ActionButton v-if="hasFilters" @click="clearFilters">{{ t('readerClearFilters') }}</ActionButton>
        </div>
        <ul v-if="filtered.length" class="reader-list domain-list card-grid row row-cols-1"
          :class="{ 'row-cols-md-2': !parentId }">
          <li v-for="item in filtered" :key="item.id" class="col reader-record"
            :class="{ 'with-publication-summary': summaries.has(item.id) }">
            <CardLink :to="itemLink(item)" :title="item.content.title"
              :description="itemSummary(item)">
              <RecentUpdateDates :author-status="item.authorStatus" :public-since="item.publicSince" :published-at="item.publishedAt"
                :tags="item.kind==='tip'?tipTags(item):undefined" />
            </CardLink>
            <div v-if="summaries.has(item.id) && (item.kind==='category'||latestRows(item.id).length)"
              class="public-child-summary" :data-reader-summary="item.id">
              <p v-if="item.kind==='category'" data-public-setting-count>{{ t(includePrivate?'readerVisibleSettingCount':'readerPublishedSettingCount') }}：{{ summaries.get(item.id)?.count }}</p>
              <ul v-if="latestRows(item.id).length">
                <li v-for="row in latestRows(item.id)" :key="row.node.id">
                  <span>{{ row.label }}: <NuxtLink :to="publicNodeRoute(tree??[],row.node.id)??'#'">{{ row.node.content.title }}</NuxtLink></span>
                  <RecentUpdateDates :author-status="row.node.authorStatus" :public-since="row.node.publicSince" :published-at="row.node.publishedAt" :highlight="row.highlight" />
                </li>
              </ul>
            </div>
          </li>
        </ul>
        <p v-else class="note">{{ t(emptyMessage) }}</p>
        </template>
        <section v-else>
          <h2 class="section-heading">{{ t('readerKindGrammar') }}</h2>
          <ul class="reader-list"><li v-for="g in grammar" :key="g.id">
            <CardLink :to="itemLink(g)" :title="g.content.title" :description="richContentPlainText(g.content.body??'')">
              <RecentUpdateDates :author-status="g.authorStatus" :public-since="g.publicSince" :published-at="g.publishedAt" />
            </CardLink>
          </li></ul>
        </section>
      </template>
    </ReaderPanel>
  </div>
</template>
<style scoped>
.domain-list { margin-top:1rem; }
.dictionary-views { display:flex; flex-wrap:wrap; gap:var(--space-action-gap); margin-block:1rem; }
.dictionary-views [aria-current] { box-shadow:inset 0 -4px var(--color-concept-main); }
.reader-record { display:flex; flex-direction:column; min-width:0; }
.with-publication-summary:has(.public-child-summary) .card-link { height:auto; flex:1; border-bottom-left-radius:0; border-bottom-right-radius:0; }
.public-child-summary { background:var(--color-background-soft); border:1px solid var(--color-border-base); border-top:0; border-radius:0 0 var(--radius-input) var(--radius-input); }
.public-child-summary a { display:inline; padding:0; border:0; text-decoration:underline; }
.public-child-summary { padding:.5rem var(--space-card-padding);color:var(--color-text-note);font-size:var(--font-size-s);overflow-wrap:anywhere; }
.public-child-summary p { margin:0; }
.public-child-summary ul { display:grid;gap:.5rem;list-style:none;margin:0;padding:0; }
.public-child-summary li { display:grid;gap:.2rem; }
.domain-results { display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-top:.75rem; }
.domain-results p { margin:0; }
.domain-filters { display:flex;flex-wrap:wrap;gap:var(--space-field-group-gap); }
.domain-filters label { flex:1 1 12rem;min-width:0; }
.settings-scope { display:inline-flex; margin-bottom:var(--space-field-group-gap); }
.domain-filters .name-only { display:flex; gap:.5rem; align-items:center; align-self:end; min-height:44px; }
.name-only input { width:auto; margin:0; }
</style>
