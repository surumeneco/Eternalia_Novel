<script setup lang="ts">
import ReaderEventDialog from '~/components/ReaderEventDialog.vue';
const eventDialog=ref<InstanceType<typeof ReaderEventDialog>|null>(null);
const {readerRoot}=useReaderScope();
import type { ReaderScreenNode,ReaderKind } from '~/types/reader';
import { publicAreaRoute,publicNodeRoute } from '~/utils/public-node-route';
import { publishedChapterSequence } from '~/utils/chapter-navigation';
import { parseTipTags, compareEventsWithinPeriod, parseRelativeYear } from '@eternalia/contracts';
const props=defineProps<{ seriesId:string; nodeId:string; kind:ReaderKind; languageDetails?:boolean; preview?:{title:string;source:string;pages:string[];initialPage?:number;returnTo:string;unsaved:boolean} }>();
const {t,language}=useUiLocale();
const route=useRoute();
const {data:tree,pending,error,refresh,clear}=await useReaderFetch<ReaderScreenNode[]>(props.preview?'chapter-preview':'detail',
  ()=>props.preview?'/api/admin/reader/series/'+encodeURIComponent(props.seriesId)+'/chapters/'+encodeURIComponent(props.nodeId)+'/navigation':
    readerRoot.value+'/series/'+encodeURIComponent(props.seriesId)+'/screen/detail/'+encodeURIComponent(props.nodeId));
const item=computed(()=>{
  const node=tree.value?.find(n=>n.id===props.nodeId);
  return props.preview&&node?.kind==='chapter'?{...node,content:{
    title:props.preview.title,body:props.preview.source,pages:props.preview.pages,details:node.content.details,
  }}:node;
});
const tags = computed(() => {
  if (item.value?.kind !== 'tip') return [];
  try { return parseTipTags(item.value.content.details.tags ?? '[]'); } catch { return []; }
});
const {revalidating}=usePublicReaderRevalidation([{clear,refresh}]);
const valid=computed(()=>{
  const base=publicNodeRoute(tree.value??[],props.nodeId);
  const path=props.languageDetails&&base?base+'/details':base;
  return item.value?.kind===props.kind&&(props.kind==='word'||typeof item.value.content.body==='string')&&(props.preview?props.kind==='chapter'&&!!base:path===route.path);
});
const unavailable=computed(()=>isPublicUnavailable(error.value)||(!error.value&&!valid.value));
if (import.meta.server) usePublicDocumentStatus(unavailable.value, error.value);
const hasContent=computed(()=>!error.value&&!pending.value&&!revalidating.value&&valid.value);
const byId=computed(()=>new Map((tree.value??[]).map(n=>[n.id,n])));
const router=useRouter();
if (props.languageDetails || props.kind==='grammar' || props.kind==='word') useWordPosition();
function dictionaryLink(path:string){
  const { q, pos }=route.query;
  return router.resolve({path,query:{
    q:typeof q==='string'&&q?q:undefined,
    pos:typeof pos==='string'&&pos?pos:undefined,
  }}).fullPath;
}
const crumbs=computed(()=>{
  const path:{label:string;to?:string}[]=[{label:t('home'),to:'/'}];
  const chain:ReaderScreenNode[]=[];
  let node=byId.value.get(props.nodeId);
  while(node&&chain.length<7){chain.unshift(node);node=node.parentId?byId.value.get(node.parentId):undefined;}
  const area=props.kind==='chapter'?'stories':(['tip','tipSection','category'].includes(props.kind)?'settings':
    (['word','grammar','language'].includes(props.kind)?'dictionaries':'timeline'));
  const label=area==='stories'?t('stories'):area==='settings'?t('tips'):area==='dictionaries'?t('dictionaries'):t('timeline');
  for(const [i,n] of chain.entries()){
    if(i===0&&n.kind==='series'){
      path.push({label:n.content.title,to:publicNodeRoute(tree.value??[],n.id)??undefined});
      path.push({label,to:publicAreaRoute(props.seriesId,area)});
    }else{
      const isLast=i===chain.length-1&&!props.languageDetails;
      const to=isLast?undefined:publicNodeRoute(tree.value??[],n.id)??undefined;
      path.push({label:n.content.title,to:to&&n.kind==='language'?dictionaryLink(to):to});
    }
  }
  if(props.preview&&path.length)path[path.length-1]!.label=props.preview.title;
  if(props.languageDetails)path.push({label:t('readerDetails')});
  return path;
});
const detailChildren=computed(()=>valid.value?(tree.value??[]).filter(n=>n.parentId===props.nodeId&&
  ((props.kind==='tip'&&n.kind==='tipSection')||(props.kind==='language'&&n.kind==='grammar')))
  .sort((a,b)=>a.order-b.order||a.content.title.localeCompare(b.content.title,'ja')||a.id.localeCompare(b.id)):[]);
function sectionAnchor(id:string){ return 'setting-section-'+id; }
function revealSection(id:string){
  const element=document.getElementById(sectionAnchor(id));
  if(element instanceof HTMLDetailsElement){
    element.open=true;
    element.querySelector('summary')?.focus({preventScroll:true});
  }
}
const timelinePeriod=computed(()=>{
  const node=item.value;
  if (!node || !valid.value) return null;
  const period=node.kind==='periodization'?byId.value.get(node.id):node.kind==='event'&&node.parentId?byId.value.get(node.parentId):null;
  return period?.kind==='periodization'&&period.parentId===props.seriesId?period:null;
});
const periodOffset=computed(()=>timelinePeriod.value?.content.details.timelineBaseYear??null);
const localEventYear=computed(()=>parseRelativeYear(item.value?.content.details.year));
function eventCommonYear(event:ReaderScreenNode){return event.content.details.timelineBaseYear??null;}
const periodEvents=computed(()=>props.kind==='periodization'&&timelinePeriod.value
  ? (tree.value??[]).filter(n=>n.kind==='event'&&n.parentId===props.nodeId).sort(compareEventsWithinPeriod):[]);
const displayDetails=computed(()=>Object.fromEntries(Object.entries(item.value?.content.details??{}).filter(([key])=>
  !(item.value?.kind==='tip'&&['tags','relatedTips'].includes(key))&&
  !(item.value?.kind==='word'&&key==='meanings')&&
  !(item.value?.kind==='language'&&['characters','wordClasses','usagePeriod'].includes(key))&&
  !(item.value?.kind==='periodization'&&key==='relativeYears')&&
  !(['periodization','event'].includes(item.value?.kind??'')&&['timelineBaseId','timelineBaseTitle','timelineBaseYear'].includes(key))&&
  !(item.value?.kind==='event'&&key==='year'))));
const sequence=computed(()=>props.kind==='chapter'?publishedChapterSequence(tree.value??[],props.seriesId):[]);
const index=computed(()=>sequence.value.findIndex(n=>n.id===props.nodeId));
const prev=computed(()=>index.value>0?sequence.value[index.value-1]:null);
const next=computed(()=>index.value>=0?sequence.value[index.value+1]??null:null);
const languageHome=computed(()=>{
  const node=byId.value.get(props.nodeId);
  const lang=node?.kind==='language'?node:node?.parentId?byId.value.get(node.parentId):null;
  return lang?.kind==='language'?publicNodeRoute(tree.value??[],lang.id):null;
});
</script>
<template>
  <div><TopicPath :items="hasContent?crumbs:[{label:t('home'),to:'/'}]" />
    <ReaderPanel>
      <ReadingSkeleton v-if="revalidating||pending" :label="t('loading')" />
      <div v-else-if="error||!valid" role="alert"><PageTitle :title="t(unavailable?'readerErrorNotPublic':'readerLoadFailure')" />
        <ActionButton v-if="!unavailable" variant="solid" @click="refresh()">{{ t('retry') }}</ActionButton></div>
      <article v-else-if="item">
        <PageTitle :title="item.content.title">
          <template #actions>
            <ActionButton v-if="preview" :to="preview.returnTo">{{ t('studioPreviewReturn') }}</ActionButton>
            <AuthorEditLink v-else :title="item.content.title" :item-id="item.id" :item-kind="kind" :series-id="seriesId" />
          </template>
        </PageTitle>
        <span v-if="preview" class="visually-hidden">{{ t(preview.unsaved?'studioPreviewUnsaved':'studioPreviewSaved') }}</span>
        <RecentUpdateDates v-if="!preview||!item.authorStatus"  :author-status="item.authorStatus" :published-at="item.publishedAt" :public-since="item.publicSince" :tags="tags" />
        <div v-if="kind==='periodization'||kind==='event'" class="timeline-detail">
          <p v-if="kind==='event'&&timelinePeriod" class="timeline-detail-period">
            {{ t('readerKindPeriodization') }}：<NuxtLink :to="publicNodeRoute(tree??[],timelinePeriod.id)??'#'">{{ timelinePeriod.content.title }}</NuxtLink>
          </p>
          <dl class="reader-details timeline-detail-years">
            <template v-if="kind==='periodization'">
              <dt>{{ item.content.details.timelineBaseTitle }} - {{ t('readerTimelineBaseYear') }} ({{ t('readerPeriodZeroLabel') }})</dt><dd>{{ periodOffset ?? t('readerRefYearUnavailable') }}</dd>
            </template>
            <template v-else>
              <dt>{{ t('readerTimelineLocalYear') }}</dt><dd>{{ localEventYear ?? t('readerRefYearUnavailable') }}</dd>
              <dt>{{ item.content.details.timelineBaseTitle }} - {{ t('readerTimelineBaseYear') }}</dt><dd>{{ eventCommonYear(item) ?? t('readerRefYearUnavailable') }}</dd>
            </template>
          </dl>
        </div>
        <dl v-if="kind==='language'&&item.content.details.usagePeriod" class="reader-details">
          <dt>{{ t('languageUsagePeriod') }}</dt><dd>{{ item.content.details.usagePeriod }}</dd>
        </dl>
        <RichContent v-if="kind!=='word'" :initial-page="preview?.initialPage" :source="item.content.body??''" :pages="kind==='chapter'?item.content.pages:undefined" :paged="kind==='chapter'" />
        <TipLinksReader v-if="kind==='tip'" :related-tips="item.content.details.relatedTips" />
        <WordMeaningsReader v-if="kind==='word'" :serialized="item.content.details.meanings" />
        <LanguageStructureReader v-if="kind==='language'" :characters="item.content.details.characters" :word-classes="item.content.details.wordClasses" />
        <section v-if="kind==='tip'&&detailChildren.length">
          <nav class="setting-section-toc" :aria-label="t('readerToc')">
            <h2>{{ t('readerToc') }}</h2>
            <ol><li v-for="child in detailChildren" :key="child.id">
              <a :href="'#'+sectionAnchor(child.id)" @click="revealSection(child.id)">{{ child.content.title }}</a>
            </li></ol>
          </nav>
          <details v-for="child in detailChildren" :key="child.id" :id="sectionAnchor(child.id)" class="setting-section" open>
            <summary>{{ child.content.title }}</summary>
            <RichContent :source="child.content.body??''" />
            <NuxtLink :to="publicNodeRoute(tree??[],child.id)??'#'"><span class="visually-hidden">{{ child.content.title }} - </span>{{ t('readerDetails') }}</NuxtLink>
          </details>
        </section>
        <section v-if="kind==='language'&&detailChildren.length">
          <h2>{{ t('readerKindGrammar') }}</h2>
          <ul class="reader-list"><li v-for="child in detailChildren" :key="child.id">
            <NuxtLink :to="dictionaryLink(publicNodeRoute(tree??[],child.id)??route.path)">{{ child.content.title }}</NuxtLink>
          </li></ul>
        </section>
        <section v-if="kind==='periodization'" class="timeline-detail-events">
          <ReaderEventDialog ref="eventDialog" />
          <h2>{{ t('readerTimelinePeriodEvents') }}</h2>
          <p v-if="!periodEvents.length">{{ t('readerNoEventsInPeriod') }}</p>
          <ul v-else class="reader-list">
            <li v-for="event in periodEvents" :key="event.id">
              <a :href="publicNodeRoute(tree??[],event.id)??'#'" aria-haspopup="dialog"
                @click="eventDialog?.show($event,event,seriesId)">{{ event.content.title }}</a>
              <dl class="event-years">
                <div><dt>{{ t('readerTimelineLocalYear') }}</dt><dd class="event-year-value">{{ parseRelativeYear(event.content.details.year) ?? t('readerRefYearUnavailable') }}</dd></div>
                <div><dt>{{ item.content.details.timelineBaseTitle }} - {{ t('readerTimelineBaseYear') }}</dt><dd class="event-year-value">{{ eventCommonYear(event) ?? t('readerRefYearUnavailable') }}</dd></div>
              </dl>
            </li>
          </ul>
        </section>
        <NuxtLink v-if="kind==='periodization'||kind==='event'" class="timeline-detail-back" :to="publicAreaRoute(seriesId,'timeline')">{{ t('readerBackToTimeline') }}</NuxtLink>
        <dl v-if="Object.keys(displayDetails).length" class="reader-details"><template v-for="(value,key) in displayDetails" :key="key">
          <dt>{{ key }}</dt><dd>{{ value }}</dd>
        </template></dl>
        <nav v-if="kind==='chapter'" class="chapter-navigation" :aria-label="t('readerChapterNavigation')">
          <ActionButton v-if="prev" class="chapter-previous" :to="publicNodeRoute(tree??[],prev.id)??'#'"><i class="bi bi-arrow-left" aria-hidden="true" /> {{ t('readerPreviousChapter') }} {{ prev.content.title }}</ActionButton>
          <ActionButton v-if="item.parentId" class="chapter-contents" :to="publicNodeRoute(tree??[],item.parentId)??'#'">{{ t('readerBackToToc') }}</ActionButton>
          <ActionButton v-if="next" class="chapter-next" :to="publicNodeRoute(tree??[],next.id)??'#'">{{ t('readerNextChapter') }} {{ next.content.title }} <i class="bi bi-arrow-right" aria-hidden="true" /></ActionButton>
        </nav>
        <nav v-else-if="languageHome" class="dictionary-return" :aria-label="t('dictionaries')">
          <NuxtLink v-if="kind==='grammar'" :to="dictionaryLink(languageHome+'/details')">{{ t('readerBackToLanguageDetails') }}</NuxtLink>
          <NuxtLink :to="dictionaryLink(languageHome)">{{ t('readerBackToWords') }}</NuxtLink>
        </nav>
      </article>
    </ReaderPanel>
  </div>
</template>
<style scoped>
.setting-section-toc { margin:1rem 0; }
.setting-section-toc ol { display:grid; padding-inline-start:1.5rem; }
.setting-section-toc li { min-width:0; }
.setting-section-toc a { overflow-wrap:anywhere; }
.setting-section { margin:0; padding:0 0 1rem; border-top:1px solid var(--color-border-base); }
.setting-section:not([open]) { padding-bottom:0; }
.setting-section summary { padding:1rem 0; cursor:pointer; font-weight:600; font-size:1.1rem; overflow-wrap:anywhere; }

.dictionary-return { display:flex; flex-wrap:wrap; gap:var(--space-field-group-gap); }
.timeline-detail-years { margin-block:1rem; }
.timeline-detail-events { margin-block:1.5rem; }
.timeline-detail-events li { padding-block:.75rem; border-bottom:1px solid var(--color-border-base); }
.timeline-detail-events a,.timeline-detail-back { display:block; padding-block:.5rem; overflow-wrap:anywhere; }
.event-years { display:flex; flex-wrap:wrap; gap:.5rem 1rem; margin:0; }
.event-years div { display:flex; flex-wrap:wrap; gap:.25rem; }
.event-years dt { color:var(--color-text-note); }
.event-years dd { margin:0; }
.reader-details { display:grid;grid-template-columns:minmax(5rem,auto) 1fr;gap:.6rem 1rem; }
.reader-details dt { color:var(--color-text-note); }
.reader-details dd { margin:0;overflow-wrap:anywhere; }
/* Keep the three semantic positions even when a boundary link is absent.
 * Grid columns do not depend on the presence or length of a chapter title. */
.chapter-navigation {
  border-top: 1px solid var(--color-border-base);
  padding-top: 1rem;
  margin-top: 2rem;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .5rem;
  align-items: stretch;
}
.chapter-navigation .inline-action { min-width:0; min-height:48px; padding:.5rem; grid-row:1; }
.chapter-previous { grid-column: 1; justify-content: flex-start; }
.chapter-contents { grid-column: 2; justify-content: center; text-align: center; }
.chapter-next { grid-column: 3; justify-content: flex-end; text-align: right; }
</style>
