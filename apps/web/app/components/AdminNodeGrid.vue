<script setup lang="ts">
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
  return (formatJstLocalDateTime(value)?.replace('T',' ')??t('gridDraftTimeUnknown'));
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
const upperParents=computed(()=>(nodes.value??[]).filter(n=>n.kind==='volume'&&inSeries(n)));
const availableParents=computed(()=>(nodes.value??[]).filter(n=>n.kind===directKind.value&&inSeries(n)));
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
    return tag?[tag.group,tag.name].filter(Boolean).join(' / '):t('gridUnavailableTag');
  }).join('、');
}
const classesByLanguage=computed(()=>new Map<string,readonly LanguageWordClass[]>(eligibleParents.value.filter(n=>n.kind==='language').map(n=>{
  try{return [n.id,parseLanguageWordClasses(n.draft.details.wordClasses??'[]')] as const;}
  catch{return [n.id,[]] as const;}
})));
const speechOptions=computed(()=>eligibleParents.value.filter(n=>n.kind==='language'&&(!selectedParent.value||n.id===selectedParent.value.id)).flatMap(n=>
  (classesByLanguage.value.get(n.id)??[]).map(cls=>({value:n.id+'/'+cls.id,label:selectedParent.value?cls.name:n.draft.title+' / '+cls.name}))));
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
    return name+'：'+excerpt(meaning.definition,65);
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
const records=computed(()=>{
  if(scopedSections.value&&!selectedParent.value)return [];
  const rows=(nodes.value??[]).filter(node=>node.kind===props.kind&&inSeries(node)&&
    (props.kind!=='chapter'||!upperFilter.value||ancestry(node).some(n=>n.kind==='volume'&&n.id===upperFilter.value))&&
    (!selectedParent.value||node.parentId===selectedParent.value.id)&&matchesSearch(node)&&matchesDate(node));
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
function effectiveStatus(node:AdminGridNode):string{
  const status=authorPublicationStatus(node,byId.value,authorityNow.value);
  if(status.label==='pubAncestorPrivate')return t(status.label)+'：'+parentHeading(status.ancestor.kind)+' '+(status.ancestor.published?.value.title??status.ancestor.draft.title);
  if(status.label==='pubPending')return t(status.label)+'：'+(formatJstDisplay(status.startsAt,language.value,'second')??t('pubUnset'))+' JST';
  return t(status.label);
}
function editorPath(node:AdminGridNode):string{
  return adminEditPath(props.seriesId??node.id,node.kind,node.id);
}
</script>
<template>
  <PageFrame :items="breadcrumbs"><PageTitle :title="title" />
    <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
    <div v-else-if="!auth?.authenticated" role="alert">{{ t('studioLoginRequired') }}</div>
    <template v-else>
      <slot name="navigation" />
      <p v-if="scopedSections&&seriesId&&!pending&&!error" class="section-scope">
        <NuxtLink v-if="selectedParent" :to="adminEditPath(seriesId,'tip',selectedParent.id)">
          {{ t('tipSectionBack') }}：{{ selectedParent.draft.title }}
        </NuxtLink>
        <NuxtLink :to="adminGridPath(seriesId,'tipSection')">{{ t('tipSections') }} ({{ t('studioFilterAll') }})</NuxtLink>
      </p>
      <div v-if="!pending&&!error&&(!scopedSections||selectedParent)" class="grid-controls">
        <div class="grid-filters">
          <label v-if="kind==='chapter'">{{ parentHeading('volume') }}
            <select v-model="upperFilter" data-parent-filter="volume">
              <option value="">{{ t('studioFilterAll') }}</option>
              <option v-for="parent in upperParents" :key="parent.id" :value="parent.id">{{ parent.draft.title }}</option>
            </select>
          </label>
          <label v-if="hasParentFilter&&directKind&&!scopedSections">{{ parentHeading(directKind) }}
            <select v-model="parentFilter" :data-parent-filter="directKind">
              <option value="" :disabled="eligibleParents.length===1">{{ t('studioFilterAll') }}</option>
              <option v-for="parent in eligibleParents" :key="parent.id" :value="parent.id">{{ parent.draft.title }}</option>
            </select>
          </label>
          <label v-if="kind!=='tip'&&kind!=='word'">{{ t('gridNameSearch') }}
            <input v-model="query" type="search" :placeholder="t('gridNameSearch')" />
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
          <label>{{ t('gridDateField') }}
            <select v-model="dateField" data-grid-date-field>
              <option value="">{{ t('gridDateNone') }}</option>
              <option v-for="(label,field) in dateLabels" :key="field" :value="field">{{ t(label) }}</option>
            </select>
          </label>
          <template v-if="dateField">
            <label>{{ t('gridDateFrom') }}<input v-model="rangeStart" type="datetime-local" step="1" data-grid-range-start :aria-invalid="!!dateRange.error" /></label>
            <label>{{ t('gridDateThrough') }}<input v-model="rangeEnd" type="datetime-local" step="1" data-grid-range-end :aria-invalid="!!dateRange.error" /></label>
          </template>
        </div>
        <p v-if="dateField&&dateRange.error" role="alert" data-grid-range-error class="error-text">{{ t(dateRange.error) }}</p>
        <div class="grid-filter-summary">
          <p v-if="!tagSearchIncomplete">{{ t('pubResultsLabel') }} {{ records.length }} {{ t('pubResultsUnit') }}</p>
          <button v-if="records.length&&hasFilters" type="button" class="inline-action" @click="clearFilters()">{{ t('readerClearFilters') }}</button>
        </div>
        <div v-if="kind==='tip'&&tagStatus==='error'" role="alert" class="error-text"><p>{{ t('gridTagLoadError') }}</p><button type="button" class="inline-action action-primary" @click="tagRetry++">{{ t('retry') }}</button></div>
        <p v-if="tagSearchIncomplete" role="status">{{ t('gridTagSearchIncomplete') }}</p>
        <div class="grid-create">
          <NuxtLink v-if="kind==='series'" :to="adminCreatePath(null,'series',null)" class="inline-action action-primary">{{ t('studioNewSeries') }}</NuxtLink>
          <NuxtLink v-else-if="selectedParent&&seriesId" :to="adminCreatePath(seriesId,kind,selectedParent.id)" class="inline-action action-primary">
            {{ t('studioCreate') }} ({{ selectedParent.draft.title }})
          </NuxtLink>
          <template v-else-if="missingParent&&directKind&&seriesId">
            <p class="note">{{ t('gridParentMissing').replace('{target}',parentHeading(directKind)) }}</p>
            <NuxtLink :to="adminGridPath(seriesId,directKind)" class="inline-action">{{ t('gridManageParent').replace('{target}',parentHeading(directKind)) }}</NuxtLink>
          </template>
          <p v-else-if="hasParentFilter&&directKind&&eligibleParents.length">{{ wording(parentHeading(directKind)+'を選択してください。','Select '+parentHeading(directKind)+' to add an item.') }}</p>
          <NuxtLink v-if="orderPath" :to="orderPath" class="inline-action">{{ t('studioReorder') }}</NuxtLink>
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
      <div v-else-if="records.length" class="admin-grid-scroller management-table-scroll" tabindex="0" role="region" :aria-label="title">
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
          <th scope="col">{{ t('pubSelfLabel') }}</th>
          <th scope="col">{{ t('pubSnapshotLabel') }}</th><th scope="col">{{ t('gridEffectiveStatus') }}</th><th scope="col">{{ t('pubEdit') }}</th></tr></thead>
          <tbody><tr v-for="node in records" :key="node.id">
            <th scope="row"><NuxtLink v-if="kind==='series'" :to="'/admin/series/'+encodeURIComponent(node.id)">{{ node.draft.title }}</NuxtLink><template v-else>{{ node.draft.title }}</template></th>
            <td v-for="parent in parentColumns" :key="parent">{{ parentTitle(node,parent) }}</td>
            <template v-if="kind==='category'">
              <td>{{ managedTipCounts.get(node.id)??0 }}</td>
              <td>{{ publicTipCounts===null?t('gridCountUnavailable'):(publicTipCounts.get(node.id)??0) }}</td>
            </template>
            <td v-if="kind==='tip'">{{ tagSummary(node) }}</td>
            <td v-if="kind==='word'" class="grid-senses">{{ wordSummary(node) }}</td>
            <td v-if="kind==='language'">{{ node.draft.details.usagePeriod || t('pubUnset') }}</td>
            <td v-if="kind==='periodization'">{{ parseRelativeYear(node.draft.details.relativeYears) ?? t('readerRefYearUnavailable') }}</td>
            <template v-if="kind==='event'">
              <td>{{ parseRelativeYear(node.draft.details.year) ?? t('readerRefYearUnavailable') }}</td>
              <td>{{ draftCommonYear(node) ?? t('readerRefYearUnavailable') }}</td>
            </template>
            <td v-if="kind!=='word'">{{ node.order }}</td>
            <template v-if="kind==='chapter'">
              <td>{{ dateField==='draft' ? dateDisplay(node,'draft') : node.draftUpdatedAt == null ? t('gridDraftTimeUnknown') : (formatJstDisplay(node.draftUpdatedAt, language) ?? t('gridDraftTimeUnknown')) }}</td>
              <td>{{ dateField==='published' ? dateDisplay(node,'published') : node.published ? (formatJstDisplay(node.published.publishedAt, language) ?? t('gridDraftTimeUnknown')) : t('pubNoSnapshot') }}</td>
            </template>
            <td v-if="extraDateColumn">{{ dateDisplay(node,extraDateColumn) }}</td>
            <td>{{ node.isPublic?t('pubPublic'):t('pubPrivate') }}</td>
            <td>{{ node.published?t('pubYes'):t('pubNo') }}</td>
            <td>{{ effectiveStatus(node) }}</td>
            <td><NuxtLink :to="editorPath(node)">{{ t('pubEdit') }}</NuxtLink></td>
          </tr></tbody>
        </table>
      </div>
    </template>
  </PageFrame>
</template>
<style scoped>
.section-scope { display:flex; flex-wrap:wrap; gap:var(--space-field-group-gap); overflow-wrap:anywhere; }
.grid-filters { display:flex; flex-wrap:wrap; gap:var(--space-field-group-gap); }
.grid-filters label { flex:1 1 12rem; min-width:0; }
.grid-filter-summary { display:flex; align-items:center; flex-wrap:wrap; gap:var(--space-action-gap); margin-top:var(--space-field-group-gap); }
.grid-filter-summary p { margin:0; }
.grid-create { display:flex;flex-wrap:wrap;gap:var(--space-action-gap);margin:1rem 0; }
.grid-senses { white-space:pre-line; overflow-wrap:anywhere; min-width:10rem; }
</style>
