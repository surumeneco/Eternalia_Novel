<script setup lang="ts">
import { groupOrder } from '~/utils/grid-order';
import type { AdminGridNode } from '@eternalia/contracts';
import type { ReaderKind } from '~/types/reader';
import { adminCreatePath, adminEditPath, adminGridPath, adminOrderPath, isManualOrderKind } from '~/utils/admin-node-route';
import { createDictionarySpellingComparator, dictionaryCharacters } from '~/utils/dictionary-order';
import { timelineYearIn, parseRelativeYear, parseTipTagIds, parseWordMeanings, parseLanguageWordClasses, type LanguageWordClass } from '@eternalia/contracts';
import { tokenizeRichContent } from '~/utils/rich-content-tokenizer';
import { authorPublicationStatus, useAuthorPublicationClock } from '~/utils/author-publication-status';
import { formatJstDisplay, formatJstLocalDateTime, parseJstLocalDateTime, parseJstRangeEnd } from '~/utils/jst-publication-time';
const props=defineProps<{ seriesId?:string; kind:ReaderKind; title:string; tipId?:string; editRoot?:string }>();
const {t,language}=useUiLocale();
const upperFilter=ref('');
const parentFilter=ref('');
const query=ref('');
const speech=ref('');
const dateLabels={created:'gridCreated',draft:'gridDraftUpdated',published:'gridPublishedUpdated',start:'gridPublicationStart'} as const;
type DateField=keyof typeof dateLabels;
const dateField=ref<DateField|''>('');
const rangeStart=ref('');
const rangeEnd=ref('');
const dateRange=computed(()=>{
  const start=rangeStart.value?parseJstLocalDateTime(rangeStart.value):null;
  const end=parseJstRangeEnd(rangeEnd.value);
  const invalid=(!!rangeStart.value&&start===null)||(!!rangeEnd.value&&end===null);
  const reversed=start!==null&&end!==null&&start>end;
  return {start,end,error:invalid?'gridDateRangeInvalid' as const:reversed?'gridDateRangeReverse' as const:null};
});
function clearDates(){dateField.value='';rangeStart.value='';rangeEnd.value='';}
watch(dateField,field=>{if(!field){rangeStart.value='';rangeEnd.value='';}});
watch(()=>[props.seriesId,props.kind,props.tipId],()=>{upperFilter.value='';parentFilter.value='';query.value='';speech.value='';clearDates();});
function dateValue(node:AdminGridNode,field:DateField):number|null{
  switch(field){
    case 'created':return node.createdAt;
    case 'draft':return node.draftUpdatedAt;
    case 'published':return node.published?.publishedAt??null;
    case 'start':return node.publicSince;
  }
}
function dateDisplay(node:AdminGridNode,field:DateField):string{
  const value=dateValue(node,field);
  if(value===null)return t(field==='published'?'pubNoSnapshot':field==='start'?'pubUnset':'gridDraftTimeUnknown');
  return (formatJstLocalDateTime(value)?.replace('T',' ').padEnd(19,':00')??t('gridDraftTimeUnknown'));
}
function matchesDate(node:AdminGridNode):boolean{
  const {start,end,error}=dateRange.value;
  if(!dateField.value||error||(start===null&&end===null))return true;
  const value=dateValue(node,dateField.value);
  return value!==null&&(start===null||value>=start)&&(end===null||value<=end);
}
const extraDateColumn=computed(()=>dateField.value&&!(props.kind==='chapter'&&(dateField.value==='draft'||dateField.value==='published'))?dateField.value:null);
const {data:auth,pending:authPending,refresh:refreshAuth}=await useFetch<{authenticated:boolean}>('/api/auth/me');
const gridUrl=computed(()=>'/api/admin/grid/'+props.kind+(props.kind==='series'?'':'?seriesId='+encodeURIComponent(props.seriesId??'')));
const {data:fetchedNodes,pending:fetchPending,error:fetchError}=await useFetch<AdminGridNode[]>(gridUrl,{
  immediate:!!auth.value?.authenticated,watch:false,default:()=>[],
});
// Retain the server clock together with the response it describes. SSR data
// has no response headers, so effective status is unknown until client refresh.
const snapshot=ref<{nodes:AdminGridNode[];serverTime:number}|null>(null);
let refreshGeneration=0;
const snapshotStatus=ref<'initial'|'pending'|'ready'|'error'>('initial');
const snapshotError=shallowRef<unknown>(null);
const nodes=computed(()=>snapshot.value?.nodes??fetchedNodes.value??[]);
const serverTime=computed(()=>snapshot.value?.serverTime??null);
const pending=computed(()=>snapshotStatus.value!=='initial'?snapshotStatus.value==='pending':fetchPending.value);
const error=computed(()=>snapshotStatus.value!=='initial'?snapshotStatus.value==='error':!!fetchError.value);
const errorStatus=computed(()=>{
  const failure=(snapshotStatus.value==='initial'?fetchError.value:snapshotError.value) as {statusCode?:number;status?:number;response?:{status?:number}}|null;
  return failure?.statusCode??failure?.status??failure?.response?.status;
});
const {authorityNow,setServerTime,isDisposed}=useAuthorPublicationClock(()=>nodes.value);
async function refresh(){
  if(!auth.value?.authenticated||isDisposed())return;
  const generation=++refreshGeneration, url=gridUrl.value;
  snapshotStatus.value='pending';
  snapshotError.value=null;
  try{
    const response=await $fetch.raw<AdminGridNode[]>(url);
    const incoming=response._data;
    const sampled=Number(response.headers.get('X-Eternalia-Server-Time'));
    if(!Array.isArray(incoming)||!Number.isSafeInteger(sampled)||sampled<=0)throw new Error('Missing author snapshot');
    if(isDisposed()||generation!==refreshGeneration||url!==gridUrl.value)return;
    snapshot.value={nodes:incoming,serverTime:sampled};
    setServerTime(sampled);
    snapshotStatus.value='ready';
  }catch(cause){if(!isDisposed()&&generation===refreshGeneration&&url===gridUrl.value){snapshotError.value=cause;setServerTime(null);snapshotStatus.value='error';}}
}
interface GridTag { id:string; seriesId?:string; group:string|null; name:string; }
const tagCatalog=ref<GridTag[]>([]);
const tagStatus=ref<'idle'|'loading'|'loaded'|'error'>('idle');
const tagRetry=ref(0);
const tagSearchIncomplete=computed(()=>props.kind==='tip'&&Boolean(query.value.trim())&&tagStatus.value!=='loaded');
// The catalog is author-only and scoped to the same series as this grid.
onMounted(()=>watch([()=>props.kind,()=>props.seriesId,()=>auth.value?.authenticated,tagRetry],async ([kind,id,authenticated],_,onCleanup)=>{
  tagCatalog.value=[];tagStatus.value='idle';
  if(kind!=='tip'||!id||!authenticated)return;
  let active=true;onCleanup(()=>{active=false;});
  tagStatus.value='loading';
  try{
    const catalog=await $fetch<GridTag[]>('/api/admin/series/'+encodeURIComponent(id)+'/masters/tags');
    if(active){tagCatalog.value=catalog.filter(tag=>tag.seriesId===id);tagStatus.value='loaded';}
  }catch{if(active)tagStatus.value='error';}
},{immediate:true}));
onMounted(async()=>{await refreshAuth();if(auth.value?.authenticated)await refresh();});
watch(gridUrl,()=>{snapshot.value=null;setServerTime(null);void refresh();});
const byId=computed(()=>new Map((nodes.value??[]).map(n=>[n.id,n])));
const breadcrumbs=computed<Array<{label:string;to?:string}>>(()=>{
  const items:Array<{label:string;to?:string}>=[{label:t('home'),to:'/'},{label:t('adminHome'),to:'/admin'}];
  if(props.kind!=='series'){
    items.push({label:t('studioKindSeries'),to:adminGridPath(null,'series')});
    // Only the currently authenticated, successfully loaded author's series is a valid ancestor.
    const series=!authPending.value&&auth.value?.authenticated&&!pending.value&&!error.value&&props.seriesId
      ? byId.value.get(props.seriesId):undefined;
    if(series?.kind==='series'&&series.parentId===null){
      const root='/admin/series/'+encodeURIComponent(series.id);
      items.push({label:series.draft.title,to:root});
      if(props.kind==='volume'||props.kind==='part'||props.kind==='chapter')
        items.push({label:t('stories'),to:root+'/stories'});
      else if(props.kind==='category'||props.kind==='tip'||props.kind==='tipSection')
        items.push({label:t('tips'),to:root+'/settings'});
      else if(props.kind==='word'||props.kind==='grammar')
        items.push({label:t('dictionaries'),to:adminGridPath(series.id,'language')});
      else if(props.kind==='event')
        items.push({label:t('timeline'),to:adminGridPath(series.id,'periodization')});
      // Language and periodization are themselves the canonical area home; no self-link.
    }
  }
  return [...items,{label:props.title}];
});
function ancestry(node:AdminGridNode):AdminGridNode[]{
  const result:AdminGridNode[]=[];const seen=new Set<string>();let current:AdminGridNode|undefined=node;
  while(current&&!seen.has(current.id)){result.unshift(current);seen.add(current.id);
    current=current.parentId?byId.value.get(current.parentId):undefined;}
  return result;
}
const parentKind:Record<ReaderKind,ReaderKind|null>={series:null,volume:'series',part:'volume',chapter:'part',
  category:'series',tip:'category',tipSection:'tip',language:'series',word:'language',grammar:'language',
  periodization:'series',event:'periodization'};
const inSeries=(n:AdminGridNode)=>!props.seriesId||ancestry(n)[0]?.id===props.seriesId;
const directKind=computed(()=>parentKind[props.kind]);
const upperParents=computed(()=>groupOrder((nodes.value??[]).filter(n=>n.kind==='volume'&&inSeries(n)),byId.value));
const availableParents=computed(()=>groupOrder((nodes.value??[]).filter(n=>n.kind===directKind.value&&inSeries(n)),byId.value));
const scopedSections=computed(()=>props.kind==='tipSection'&&props.tipId!==undefined);
const eligibleParents=computed(()=>availableParents.value.filter(n=>
  scopedSections.value?n.id===props.tipId:props.kind!=='chapter'||!upperFilter.value||n.parentId===upperFilter.value));
const selectedParent=computed(()=>eligibleParents.value.find(n=>n.id===parentFilter.value)??
  (eligibleParents.value.length===1?eligibleParents.value[0]:undefined));
watch(eligibleParents,parents=>{
  if(!parents.some(n=>n.id===parentFilter.value))parentFilter.value=parents.length===1?parents[0]!.id:'';
},{immediate:true});
watch(upperParents,parents=>{if(!parents.some(n=>n.id===upperFilter.value))upperFilter.value='';});
const orderPath=computed(()=>{
  const kind=props.kind;
  if(!isManualOrderKind(kind))return null;
  if(kind==='series')return adminOrderPath(null,kind,null);
  if(!props.seriesId||!selectedParent.value)return null;
  return adminOrderPath(props.seriesId,kind,selectedParent.value.id);
});
const hasParentFilter=computed(()=>!!directKind.value&&directKind.value!=='series');
const missingParent=computed(()=>hasParentFilter.value&&availableParents.value.length===0);
const hasFilters=computed(()=>Boolean(upperFilter.value||query.value.trim()||speech.value||
  (dateField.value&&(rangeStart.value||rangeEnd.value))||
  (hasParentFilter.value&&parentFilter.value&&eligibleParents.value.length>1)));
function clearFilters(){
  upperFilter.value='';query.value='';speech.value='';clearDates();
  parentFilter.value=availableParents.value.length===1?availableParents.value[0]!.id:'';
}
const managedTipCounts=computed(()=>{
  const counts=new Map<string,number>();
  if(props.kind==='category')for(const node of nodes.value??[]){
    if(node.kind==='tip'&&node.parentId&&inSeries(node))counts.set(node.parentId,(counts.get(node.parentId)??0)+1);
  }
  return counts;
});
const publicTipCounts=computed(()=>{
  if(props.kind!=='category'||!props.seriesId||serverTime.value===null)return null;
  const counts=new Map<string,number>();
  // Count by the published parent and shared effective-publication gate,
  // using the same sampled time. No published body projection is needed.
  for(const node of nodes.value){
    if(node.kind!=='tip'||authorPublicationStatus(node,byId.value,serverTime.value).label!=='pubVisible')continue;
    const parent=node.published?.parentId!==undefined?node.published.parentId:node.parentId;
    if(parent&&byId.value.get(parent)?.kind==='category')counts.set(parent,(counts.get(parent)??0)+1);
  }
  return counts;
});
const tagsById=computed(()=>new Map(tagCatalog.value.map(tag=>[tag.id.toLowerCase(),tag])));
function tagIds(node:AdminGridNode):string[]|null{
  try{return parseTipTagIds(node.draft.details.tagIds??'[]');}catch{return null;}
}
function tagNames(node:AdminGridNode):string[]{
  return (tagIds(node)??[]).flatMap(id=>{
    const tag=tagsById.value.get(id);return tag?[tag.group??'',tag.name]:[];
  });
}
function tagSummary(node:AdminGridNode):string{
  const ids=tagIds(node);
  if(ids===null||(!node.draft.details.tagIds&&node.draft.details.tags))return t('gridUnavailableTag');
  if(!ids.length)return t('pubUnset');
  if(tagStatus.value==='idle'||tagStatus.value==='loading')return t('loading');
  if(tagStatus.value==='error')return t('gridCountUnavailable');
  return ids.map(id=>{
    const tag=tagsById.value.get(id);
    return tag?tag.name:t('gridUnavailableTag');
  }).join(' ');
}
const classesByLanguage=computed(()=>new Map<string,readonly LanguageWordClass[]>(eligibleParents.value.filter(n=>n.kind==='language').map(n=>{
  try{return [n.id,parseLanguageWordClasses(n.draft.details.wordClasses??'[]')] as const;}
  catch{return [n.id,[]] as const;}
})));
const speechOptions=computed(()=>eligibleParents.value.filter(n=>n.kind==='language'&&(!selectedParent.value||n.id===selectedParent.value.id)).flatMap(n=>
  (classesByLanguage.value.get(n.id)??[]).map(cls=>({value:n.id+'/'+cls.id,label:selectedParent.value?cls.name:n.draft.title+' - '+cls.name}))));
watch(speechOptions,options=>{if(!options.some(option=>option.value===speech.value))speech.value='';});
function wordMeanings(node:AdminGridNode){
  try{return parseWordMeanings(node.draft.details.meanings??'[]');}catch{return [];}
}
function includesText(value:string,needle:string){return value.toLocaleLowerCase().includes(needle);}
function matchingMeanings(node:AdminGridNode,needle:string){
  const eligible=wordMeanings(node).filter(meaning=>!speech.value||node.parentId+'/'+meaning.partOfSpeechId===speech.value);
  return !needle||includesText(node.draft.title,needle)?eligible:eligible.filter(meaning=>includesText(meaning.definition,needle));
}
function excerpt(source:string,limit:number){
  const plain=tokenizeRichContent(source).map(token=>token.base).join('').replace(/\s+/gu,' ').trim();
  const chars=Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(plain),part=>part.segment);
  return chars.length<=limit?plain:chars.slice(0,limit).join('')+'…';
}
function wordSummary(node:AdminGridNode):string{
  const meanings=matchingMeanings(node,query.value.trim().toLocaleLowerCase());
  if(!meanings.length)return t('readerMeaningUnregistered');
  const classes=classesByLanguage.value.get(node.parentId??'')??[];
  const rows=meanings.slice(0,3).map(meaning=>{
    const name=classes.find(cls=>cls.id===meaning.partOfSpeechId)?.name??t('gridUnavailableWordClass');
    return '['+name+'] '+excerpt(meaning.definition,65);
  });
  if(meanings.length>3)rows.push(t('readerMoreMeanings')+' '+(meanings.length-3));
  return rows.join('\n');
}
function matchesSearch(node:AdminGridNode):boolean{
  const needle=query.value.trim().toLocaleLowerCase();
  if(node.kind==='tip')return !needle||[node.draft.title,parentTitle(node,'category'),...tagNames(node)].some(value=>includesText(value,needle));
  if(node.kind==='word'){
    if(!speech.value&&includesText(node.draft.title,needle))return true;
    return matchingMeanings(node,needle).length>0;
  }
  return !needle||includesText(node.draft.title,needle);
}
const filtered=computed(()=>{
  if(scopedSections.value&&!selectedParent.value)return [];
  const rows=(nodes.value??[]).filter(node=>node.kind===props.kind&&inSeries(node)&&
    (props.kind!=='chapter'||!upperFilter.value||ancestry(node).some(n=>n.kind==='volume'&&n.id===upperFilter.value))&&
    (!selectedParent.value||node.parentId===selectedParent.value.id)&&matchesSearch(node)&&matchesDate(node));
  if(props.kind!=='word')return groupOrder(rows,byId.value);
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
const {
  records, supported:sortable, groups, draft:orderDraft, busy:ordering, failure:orderFailure, success:orderSuccess,
  partial, locked, move, reset:undoOrder, apply:applyOrder,
}=useGridOrder(props,nodes,filtered,refresh);
function rowLabel(node:AdminGridNode) {
  return ancestry(node).filter(n=>n.kind!=='series'||n.id===node.id).map(n=>n.draft.title).join(' - ');
}
function optionTitle(node:AdminGridNode) {
  return node.kind==='part' && !upperFilter.value ? rowLabel(node) : node.draft.title;
}
const orderContext=computed(()=>{
  const first=orderDraft.value?.baseline[0];
  const parent=first?.parentId ? byId.value.get(first.parentId) : undefined;
  return parent?rowLabel(parent)+' - '+props.title:t('orderAllSeries');
});
const createTo=computed(()=>props.kind==='series'?adminCreatePath(null,'series',null):
  selectedParent.value&&props.seriesId ? adminCreatePath(props.seriesId,props.kind,selectedParent.value.id) : null);
const createLabel=computed(()=>props.kind==='series'?t('studioNewSeries'):
  [selectedParent.value?optionTitle(selectedParent.value):'',parentHeading(props.kind),t('studioCreate')].filter(Boolean).join(' - '));
const areaTabs=computed(()=>{
  if(!props.seriesId)return null;
  const lists: Array<{label:string; kinds:ReaderKind[]}>=[
    {label:t('stories'),kinds:['volume','part','chapter']},
    {label:t('tips'),kinds:['category','tip']},
    {label:t('dictionaries'),kinds:['language','word','grammar']},
    {label:t('timeline'),kinds:['periodization','event']},
  ];
  return lists.find(area=>area.kinds.includes(props.kind));
});
const parentColumns=computed<ReaderKind[]>(()=>{
  const columns:ReaderKind[]=props.kind==='chapter'?['volume','part']:hasParentFilter.value?[directKind.value!]:[];
  return columns.filter(kind=>!(kind==='volume'&&props.kind==='chapter'&&(upperFilter.value||selectedParent.value))&&
    !(kind===directKind.value&&selectedParent.value));
});
const wording=(ja:string,en:string)=>language.value==='en'?en:ja;
function parentHeading(kind:ReaderKind):string{
  switch(kind){
    case 'series':return t('studioKindSeries');
    case 'volume':return t('readerKindVolume');
    case 'part':return t('readerKindPart');
    case 'category':return t('readerKindCategory');
    case 'tip':return t('readerKindTip');
    case 'tipSection':return t('readerKindTipSection');
    case 'chapter':return t('readerKindChapter');
    case 'word':return t('readerKindWord');
    case 'grammar':return t('readerKindGrammar');
    case 'event':return t('readerKindEvent');
    case 'language':return t('readerKindLanguage');
    case 'periodization':return t('readerKindPeriodization');
    default:return t('studioKindLabel');
  }
}
function parentTitle(node:AdminGridNode,kind:ReaderKind):string{
  return ancestry(node).find(n=>n.id!==node.id&&n.kind===kind)?.draft.title??'—';
}
const draftTimelineBase=computed(()=>nodes.value?.find(n=>n.kind==='periodization'&&n.parentId===props.seriesId&&n.draft.details.timelineBase==='true'));
const draftTimelineLabel=computed(()=>draftTimelineBase.value?draftTimelineBase.value.draft.title+' — '+t('readerTimelineBaseYear'):t('readerRefYearUnavailable'));
function draftCommonYear(node:AdminGridNode):string|null{
  const period=node.parentId?byId.value.get(node.parentId):undefined;
  return period?.kind==='periodization'&&inSeries(period)
    &&draftTimelineBase.value
    ? timelineYearIn(period.draft.details.relativeYears,node.draft.details.year):null;
}
const {publication,ownColumn,readerColumn}=usePublicationLabels(byId,authorityNow);
function editorPath(node:AdminGridNode):string{
  return adminEditPath(props.seriesId??node.id,node.kind,node.id);
}
const {remember}=useEditorReturn();
const route=useRoute();
const gridState=useState<Record<string,{
  upper:string; parent:string; term:string; pos:string; date:DateField|''; start:string; end:string;
  scroll:number; left:number; focus:string; row:number; expanded:boolean;
}>>('author-grid-state',()=>({}));
const scroller=ref<HTMLElement|null>(null), dates=ref<HTMLDetailsElement|null>(null);
const key=route.fullPath;
onBeforeRouteLeave((_to,from)=>{
  if (!auth.value?.authenticated || pending.value || error.value || from.fullPath!==key)return;
  const focused=document.activeElement?.closest<HTMLElement>('[data-editor]');
  const focus=focused?.dataset.editor??'';
  gridState.value??={};
  gridState.value[key]={upper:upperFilter.value,parent:parentFilter.value,term:query.value,pos:speech.value,
    date:dateField.value,start:rangeStart.value,end:rangeEnd.value,scroll:window.scrollY,left:scroller.value?.scrollLeft??0,
    focus,row:records.value.findIndex(n=>n.id===focus),expanded:!!dates.value?.open};
});
watch(snapshotStatus,async status=>{
  const previous=gridState.value?.[key];
  if(status!=='ready'||!previous||!auth.value?.authenticated)return;
  delete gridState.value[key];
  upperFilter.value=upperParents.value.some(n=>n.id===previous.upper)?previous.upper:'';
  if(eligibleParents.value.some(n=>n.id===previous.parent))parentFilter.value=previous.parent;
  query.value=previous.term;
  speech.value=previous.pos;
  dateField.value=previous.date;
  rangeStart.value=previous.start;
  rangeEnd.value=previous.end;
  await nextTick();
  if(dates.value)dates.value.open=previous.expanded;
  if(scroller.value)scroller.value.scrollLeft=previous.left;
  if (route.fullPath!==key) return;
  window.scrollTo({top:previous.scroll,behavior:'instant'});
  const links=scroller.value?.querySelectorAll<HTMLElement>('[data-editor]');
  if (!links || previous.row<0) return;
  const target=Array.from(links).find(el=>el.dataset.editor===previous.focus)??links[Math.min(previous.row,links.length-1)];
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
});
</script>
<template>
  <PageFrame :items="breadcrumbs"><PageTitle :title="title">
      <template #actions>
        <div v-if="auth?.authenticated&&!pending&&!error&&(!scopedSections||selectedParent)" class="grid-create">
          <NuxtLink v-if="createTo" :to="createTo" class="inline-action action-icon action-primary"
            :aria-label="createLabel" :title="createLabel" @click="remember(createTo)">
            <i class="bi bi-plus-square" aria-hidden="true" />
          </NuxtLink>
          <button v-else type="button" disabled class="inline-action action-icon action-primary" :aria-label="createLabel">
            <i class="bi bi-plus-square" aria-hidden="true" />
          </button>
        </div>
      </template>
    </PageTitle>
    <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
    <div v-else-if="!auth?.authenticated" role="alert">{{ t('studioLoginRequired') }}</div>
    <template v-else>
      <nav v-if="areaTabs && seriesId" class="kind-navigation" :aria-label="areaTabs.label">
        <NuxtLink v-for="tab in areaTabs.kinds" :key="tab" class="inline-action" :to="adminGridPath(seriesId,tab)"
          :aria-current="tab===kind?'page':undefined">{{ parentHeading(tab) }}</NuxtLink>
      </nav>
      <p v-if="scopedSections&&seriesId&&!pending&&!error" class="section-scope">
        <NuxtLink v-if="selectedParent" :to="adminEditPath(seriesId,'tip',selectedParent.id)">
          {{ t('tipSectionBack') }}：{{ selectedParent.draft.title }}
        </NuxtLink>
        <NuxtLink :to="adminGridPath(seriesId,'tipSection')">{{ t('tipSections') }} ({{ t('studioFilterAll') }})</NuxtLink>
      </p>
      <div v-if="!pending&&!error&&(!scopedSections||selectedParent)" class="grid-controls">
        <fieldset class="grid-filters" :disabled="ordering || !!orderDraft">
          <label v-if="kind==='chapter'">{{ parentHeading('volume') }}
            <select v-model="upperFilter" data-parent-filter="volume">
              <option value="">{{ t('studioFilterAll') }}</option>
              <option v-for="parent in upperParents" :key="parent.id" :value="parent.id">{{ optionTitle(parent) }}</option>
            </select>
          </label>
          <label v-if="hasParentFilter&&directKind&&!scopedSections">{{ parentHeading(directKind) }}
            <select v-model="parentFilter" :data-parent-filter="directKind">
              <option value="" :disabled="eligibleParents.length===1">{{ t('studioFilterAll') }}</option>
              <option v-for="parent in eligibleParents" :key="parent.id" :value="parent.id">{{ optionTitle(parent) }}</option>
            </select>
          </label>
          <label v-if="kind!=='tip'&&kind!=='word'">{{ t('gridNameSearch') }}
            <input v-model="query" type="search" />
          </label>
          <label v-if="kind==='tip'">{{ t('readerTipSearch') }}
            <input v-model="query" type="search" :aria-label="t('readerTipSearch')" :placeholder="t('gridTipSearchPlaceholder')" />
          </label>
          <template v-if="kind==='word'">
            <label>{{ t('readerWordSearch') }}
              <input v-model="query" type="search" :aria-label="t('readerWordSearch')" :placeholder="t('readerWordSearchPlaceholder')" />
            </label>
            <label>{{ t('readerPartOfSpeechFilter') }}
              <select v-model="speech" :aria-label="t('readerPartOfSpeechFilter')">
                <option value="">{{ t('readerAllPartsOfSpeech') }}</option>
                <option v-for="option in speechOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
              </select>
            </label>
          </template>
          <details ref="dates" class="advanced-filters">
            <summary>{{ wording('詳細条件','More filters') }}<span v-if="dateField"> - {{ t(dateLabels[dateField]) }} {{ rangeStart.replace('T',' ') }} – {{ rangeEnd.replace('T',' ') }} JST</span></summary>
            <div class="date-fields">
          <label>{{ t('gridDateField') }}
            <select v-model="dateField" data-grid-date-field>
              <option value="">{{ t('gridDateNone') }}</option>
              <option v-for="(label,field) in dateLabels" :key="field" :value="field">{{ t(label) }}</option>
            </select>
          </label>
          <template v-if="dateField">
            <label>{{ t('gridDateFrom') }}<JstDateTimeField v-model="rangeStart" :label="t('gridDateFrom')" data-grid-range-start :aria-invalid="!!dateRange.error" /></label>
            <label>{{ t('gridDateThrough') }}<JstDateTimeField v-model="rangeEnd" :label="t('gridDateThrough')" data-grid-range-end :aria-invalid="!!dateRange.error" /></label>
          </template>
            </div>
          </details>
        </fieldset>
        <p v-if="dateField&&dateRange.error" role="alert" data-grid-range-error class="error-text">{{ t(dateRange.error) }}</p>
        <div class="grid-filter-summary">
          <p v-if="!tagSearchIncomplete">{{ t('pubResultsLabel') }} {{ records.length }} {{ t('pubResultsUnit') }}</p>
          <button v-if="records.length&&hasFilters" :disabled="ordering||!!orderDraft" type="button" class="inline-action" @click="clearFilters()">{{ t('readerClearFilters') }}</button>
        </div>
        <div v-if="kind==='tip'&&tagStatus==='error'" role="alert" class="error-text"><p>{{ t('gridTagLoadError') }}</p><button type="button" class="inline-action action-primary" @click="tagRetry++">{{ t('retry') }}</button></div>
        <p v-if="tagSearchIncomplete" role="status">{{ t('gridTagSearchIncomplete') }}</p>
        <div class="grid-create grid-tools">
          <template v-if="missingParent&&directKind&&seriesId">
            <p class="note">{{ t('gridParentMissing').replace('{target}',parentHeading(directKind)) }}</p>
            <NuxtLink :to="adminGridPath(seriesId,directKind)" class="inline-action">{{ t('gridManageParent').replace('{target}',parentHeading(directKind)) }}</NuxtLink>
          </template>
          <p v-else-if="!selectedParent&&hasParentFilter&&directKind&&eligibleParents.length">{{ wording(parentHeading(directKind)+'を選択してください。','Select '+parentHeading(directKind)+' to add an item.') }}</p>
          <NuxtLink v-if="orderPath && !orderDraft" :to="orderPath" class="inline-action">{{ t('studioReorder') }}</NuxtLink>
          <p v-if="partial" class="note">{{ wording('一部の行が非表示のグループは条件を解除すると並べ替えられます。','Clear filters to reorder groups with hidden rows.') }}</p>
          <template v-if="orderDraft">
            <button type="button" class="inline-action" :disabled="ordering" @click="undoOrder">{{ t('orderUndo') }}</button>
            <button type="button" class="inline-action action-primary" :disabled="ordering" @click="applyOrder(orderContext)">{{ t('orderApply') }}</button>
          </template>
          <p v-if="orderSuccess" role="status" class="status-success">{{ orderSuccess }}</p>
          <template v-if="orderFailure">
            <p role="alert" class="error-text">{{ orderFailure }}</p>
            <button v-if="!orderDraft" class="inline-action" type="button" @click="undoOrder();refresh()">{{ t('orderReload') }}</button>
          </template>
        </div>
      </div>
      <div v-if="error" role="alert" class="error-text">
        <template v-if="errorStatus===401">
          <p>{{ t('apiErrorUnauthenticated') }}</p><NuxtLink to="/login">{{ t('loginTitle') }}</NuxtLink>
        </template>
        <template v-else-if="errorStatus===403">
          <p>{{ t('apiErrorForbidden') }}</p><NuxtLink to="/">{{ t('home') }}</NuxtLink>
        </template>
        <template v-else>
          <p>{{ t('gridLoadError').replace('{target}',parentHeading(kind)) }}</p>
          <button type="button" class="inline-action action-primary" @click="refresh()">{{ t('retry') }}</button>
        </template>
      </div>
      <ReadingSkeleton v-else-if="pending" :label="t('loading')" />
      <p v-else-if="scopedSections&&!selectedParent" role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p>
      <div v-else-if="!records.length && !missingParent" class="note">
        <p v-if="!tagSearchIncomplete" role="status">{{ t(hasFilters?'gridNoMatches':'gridInitialEmpty').replace('{target}',parentHeading(kind)) }}</p>
        <button v-if="hasFilters" type="button" class="inline-action" @click="clearFilters()">{{ t('readerClearFilters') }}</button>
      </div>
      <div v-else-if="records.length" ref="scroller" class="admin-grid-scroller management-table-scroll" tabindex="0" role="region" :aria-label="title">
        <table class="admin-node-grid management-table"><thead><tr><th scope="col">{{ t('studioNameHeading') }}</th>
          <th v-for="parent in parentColumns" :key="parent" scope="col">{{ parentHeading(parent) }}</th>
          <template v-if="kind==='category'">
            <th scope="col">{{ t('gridManagedTipCount') }}</th><th scope="col">{{ t('gridPublicTipCount') }}</th>
          </template>
          <th v-if="kind==='tip'" scope="col">{{ t('readerTags') }}</th>
          <th v-if="kind==='word'" scope="col">{{ t('gridWordSenses') }}</th>
          <th v-if="kind==='language'" scope="col">{{ t('languageUsagePeriod') }}</th>
          <th v-if="kind==='periodization'" scope="col">{{ draftTimelineLabel }} ({{ t('readerPeriodZeroLabel') }})</th>
          <template v-if="kind==='event'">
            <th scope="col">{{ t('readerTimelineLocalYear') }}</th><th scope="col">{{ draftTimelineLabel }}</th>
          </template>
          <th v-if="kind!=='word'" scope="col">{{ language==='en'?'Order':'表示順' }}</th>
          <template v-if="kind==='chapter'">
            <th scope="col">{{ t('gridDraftUpdated') }}</th><th scope="col">{{ t('gridPublishedUpdated') }}</th>
          </template>
          <th v-if="extraDateColumn" scope="col">{{ t(dateLabels[extraDateColumn]) }} (JST)</th>
          <th scope="col">{{ ownColumn }}</th>
          <th scope="col">{{ readerColumn }}</th><th v-if="sortable" scope="col">{{ t('studioReorder') }}</th></tr></thead>
          <tbody><tr v-for="node in records" :key="node.id">
            <th scope="row" :aria-label="node.draft.title">
              <div class="record-name">
                <NuxtLink v-if="kind==='series'" :to="'/admin/series/'+encodeURIComponent(node.id)">{{ node.draft.title }}</NuxtLink>
                <span v-else>{{ node.draft.title }}</span>
                <NuxtLink :to="editorPath(node)" class="inline-action action-icon action-accent"
                  :data-editor="node.id" :aria-label="rowLabel(node)+' - '+t('pubEdit')" :title="t('pubEdit')"
                  @click="remember(editorPath(node))"><i class="bi bi-pencil-square" aria-hidden="true" /></NuxtLink>
              </div>
            </th>
            <td :data-label="parentHeading(parent)" v-for="parent in parentColumns" :key="parent">{{ parentTitle(node,parent) }}</td>
            <template v-if="kind==='category'">
              <td :data-label="t('gridManagedTipCount')">{{ managedTipCounts.get(node.id)??0 }}</td>
              <td :data-label="t('gridPublicTipCount')">{{ publicTipCounts===null?t('gridCountUnavailable'):(publicTipCounts.get(node.id)??0) }}</td>
            </template>
            <td :data-label="t('readerTags')" v-if="kind==='tip'">{{ tagSummary(node) }}</td>
            <td :data-label="t('gridWordSenses')" v-if="kind==='word'" class="grid-senses">{{ wordSummary(node) }}</td>
            <td :data-label="t('languageUsagePeriod')" v-if="kind==='language'">{{ node.draft.details.usagePeriod || t('pubUnset') }}</td>
            <td :data-label="draftTimelineLabel + ' (' + t('readerPeriodZeroLabel') + ')'" v-if="kind==='periodization'">{{ parseRelativeYear(node.draft.details.relativeYears) ?? t('readerRefYearUnavailable') }}</td>
            <template v-if="kind==='event'">
              <td :data-label="t('readerTimelineLocalYear')">{{ parseRelativeYear(node.draft.details.year) ?? t('readerRefYearUnavailable') }}</td>
              <td :data-label="draftTimelineLabel">{{ draftCommonYear(node) ?? t('readerRefYearUnavailable') }}</td>
            </template>
            <td :data-label="language==='en'?'Order':'表示順'" v-if="kind!=='word'">{{ orderDraft && orderDraft.parentId===node.parentId ? (groups.get(node.id)?.index ?? 0) + (orderDraft.baseline[0]?.order ?? 0) : node.order }}</td>
            <template v-if="kind==='chapter'">
              <td :data-label="t('gridDraftUpdated')">{{ dateField==='draft' ? dateDisplay(node,'draft') : node.draftUpdatedAt == null ? t('gridDraftTimeUnknown') : (formatJstDisplay(node.draftUpdatedAt, language) ?? t('gridDraftTimeUnknown')) }}</td>
              <td :data-label="t('gridPublishedUpdated')">{{ dateField==='published' ? dateDisplay(node,'published') : node.published ? (formatJstDisplay(node.published.publishedAt, language) ?? t('gridDraftTimeUnknown')) : t('pubNoSnapshot') }}</td>
            </template>
            <td :data-label="t(dateLabels[extraDateColumn]) + ' (JST)'" v-if="extraDateColumn">{{ dateDisplay(node,extraDateColumn) }}</td>
            <td :data-label="ownColumn"><span :class="publication(node).live?'status-success':'error-text'">{{ publication(node).own }}</span>
              <small v-if="publication(node).timing" class="publication-timing">{{ publication(node).timing }}</small>
            </td>
            <td :data-label="readerColumn" :aria-label="publication(node).name">
              <span :class="publication(node).visible?'status-success':'error-text'">{{ publication(node).value }}</span>
              <small v-if="publication(node).reason" class="publication-timing">{{ publication(node).reason }}</small>
            </td>
            <td :data-label="t('studioReorder')" v-if="sortable">
              <AdjacentOrderButtons :index="groups.get(node.id)?.index ?? 0" :count="groups.get(node.id)?.count ?? 0"
                :disabled="locked(node)" :target-label="rowLabel(node)" @move="move(node,$event)" />
            </td>
          </tr></tbody>
        </table>
      </div>
    </template>
  </PageFrame>
</template>
<style scoped>
.publication-timing {display:block;white-space:normal;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}
.section-scope { display:flex; flex-wrap:wrap; gap:var(--space-field-group-gap); overflow-wrap:anywhere; }
.grid-filters { margin:0; padding:0; min-width:0; border:0; display:flex; flex-wrap:wrap; gap:var(--space-field-group-gap); }
.grid-filters label { flex:1 1 12rem; min-width:0; }
.grid-filter-summary { display:flex; align-items:center; flex-wrap:wrap; gap:var(--space-action-gap); margin-top:var(--space-field-group-gap); }
.grid-filter-summary p { margin:0; }
.grid-create { display:flex;flex-wrap:wrap;gap:var(--space-action-gap);margin:0; }
.grid-senses { white-space:pre-line; overflow-wrap:anywhere; min-width:10rem; }
.grid-tools { margin-top:.75rem; align-items:center; }
.grid-tools p { margin:0; }
.kind-navigation,.date-fields { display:flex; flex-wrap:wrap; gap:var(--space-action-gap); margin-block:1rem; }
.kind-navigation [aria-current="page"] { box-shadow:inset 0 -4px var(--color-concept-main); }
.advanced-filters { flex-basis:100%; min-width:0; }
.advanced-filters summary { width:fit-content; min-height:44px; cursor:pointer; overflow-wrap:anywhere; }
.record-name { display:flex; align-items:center; gap:var(--space-action-gap); min-width:9rem; }
.record-name > :first-child { min-width:0; overflow-wrap:anywhere; }
.admin-node-grid th:first-child { position:sticky; left:0; z-index:1; max-width:15rem; background:var(--color-background-base); }
.admin-node-grid thead th:first-child { background:var(--color-background-soft); }
.admin-grid-scroller { scroll-padding-inline-start:min(16rem,48vw); }
/* Stack the same cells as labelled fields. Keep real column headers for
   assistive technology and only show their visual copies on compact rows. */
@media (max-width:48rem) {
  .admin-grid-scroller { scroll-padding-inline-start:0; }
  .admin-node-grid, .admin-node-grid tbody { display:block; }
  .admin-node-grid thead {
    position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%);
  }
  .admin-node-grid tbody tr {
    display:grid; grid-template-columns:minmax(0,1fr);
    border-bottom:1px solid var(--color-border-base);
    padding-block:.5rem;
  }
  .admin-node-grid tbody th:first-child {
    position:static; max-width:none; padding:.25rem 0 .5rem; border:0; background:transparent;
  }
  .record-name { min-width:0; align-items:start; justify-content:space-between; }
  .record-name .action-icon { flex-shrink:0; }
  .admin-node-grid td {
    display:grid; grid-template-columns:minmax(0, 2fr) minmax(0, 3fr);
    align-items:baseline; gap:var(--space-action-gap); min-width:0;
    border:0; padding:.2rem 0;
  }
  .admin-node-grid td::before {
    content:attr(data-label);
    content:attr(data-label) / "";
    color:var(--color-text-note); font-size:.875rem; white-space:normal;
  }
}
</style>
