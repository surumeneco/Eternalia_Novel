<script setup lang="ts">
import { parseRelativeYear } from '@eternalia/contracts';
import type { ReaderScreenNode } from '~/types/reader';
import { publicNodeRoute } from '~/utils/public-node-route';

type Comparison = { period:string; base:string; year:string };
type Detail = Comparison & { item:ReaderScreenNode };
const { t }=useUiLocale();
const { readerRoot,checkReaderResponse }=useReaderScope();
const route=useRoute();
const titleId=useId();
const dialog=ref<HTMLDialogElement|null>(null);
const detail=shallowRef<Detail|null>(null);
const failure=ref<'readerErrorNotPublic'|'readerLoadFailure'|null>(null);
const selected=ref('');
let request:AbortController|undefined;
let restorePosition:(()=>void)|undefined;

function restore(){
  if (!selected.value) return;
  request?.abort();
  request=undefined;
  dialog.value?.close();
  selected.value='';
  detail.value=null;
  failure.value=null;
  if (restorePosition) requestAnimationFrame(restorePosition);
  restorePosition=undefined;
  window.removeEventListener('popstate',restore);
}
function dismiss(){
  if (selected.value && history.state?.eternaliaEvent===selected.value) history.back();
  else restore();
}
watch(readerRoot,restore,{flush:'sync'});
watch(()=>route.fullPath,restore);
onBeforeUnmount(restore);

// Period and recent projections may have only a title. Fetch the same authorized
// detail as a direct visit. A stale response must never reopen or refill a dialog.
async function load(node:ReaderScreenNode,seriesId:string){
  const controller=new AbortController();
  request=controller;
  try {
    const url=readerRoot.value+'/series/'+encodeURIComponent(seriesId)+'/screen/detail/'+encodeURIComponent(node.id);
    const tree=await $fetch<ReaderScreenNode[]>(url,{
      signal:controller.signal,
      onResponseError({response}){checkReaderResponse(response.status);},
    });
    if(controller.signal.aborted)return;
    const item=tree.find(n=>n.kind==='event'&&n.id===node.id&&n.parentId===node.parentId);
    const period=tree.find(n=>n.kind==='periodization'&&n.id===node.parentId&&n.parentId===seriesId);
    if(!item||!period||typeof item.content.body!=='string'||!publicNodeRoute(tree,item.id)){
      failure.value='readerErrorNotPublic';
      return;
    }
    detail.value={item,period:period.content.title,base:item.content.details.timelineBaseTitle??'—',
      year:item.content.details.timelineBaseYear??'—'};
  } catch(error){
    if(!controller.signal.aborted)failure.value=isPublicUnavailable(error)?'readerErrorNotPublic':'readerLoadFailure';
  }
}

async function show(e:MouseEvent,node:ReaderScreenNode,seriesId:string,area?:HTMLElement|null,comparison?:Comparison){
  if(node.kind!=='event'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();
  if(selected.value)return;
  const opener=e.currentTarget as HTMLElement;
  const top=area?.scrollTop??0,left=area?.scrollLeft??0,y=window.scrollY;
  restorePosition=()=>{
    if(!opener.isConnected||selected.value)return;
    area?.scrollTo({left,top,behavior:'instant'});
    window.scrollTo({top:y,behavior:'instant'});
    opener.focus({preventScroll:true});
  };
  selected.value=node.id;
  history.pushState({...history.state,eternaliaEvent:node.id},'',location.href);
  window.addEventListener('popstate',restore);
  if (comparison) detail.value={item:node,...comparison};
  else void load(node,seriesId);
  await nextTick();
  if(selected.value===node.id)dialog.value?.showModal();
}
defineExpose({ show });
</script>

<template>
  <dialog v-if="selected" ref="dialog" class="timeline-modal" :aria-labelledby="titleId"
    @cancel.prevent="dismiss" @click.self="dismiss">
    <article>
      <div class="event-heading">
        <h2 :id="titleId">{{ detail?.item.content.title ?? t('readerKindEvent') }}</h2>
        <ActionButton icon :aria-label="t('close')" autofocus @click="dismiss"><i class="bi bi-x-lg" aria-hidden="true" /></ActionButton>
      </div>
      <template v-if="detail">
        <RecentUpdateDates v-if="detail.item.authorStatus" :author-status="detail.item.authorStatus" :published-at="detail.item.publishedAt" />
        <p>{{ detail.period }} - {{ parseRelativeYear(detail.item.content.details.year)??'—' }}</p>
        <p>{{ detail.base }} - {{ detail.year }}</p>
        <RichContent :source="detail.item.content.body??''" />
      </template>
      <p v-else-if="failure" role="alert">{{ t(failure) }}</p>
      <ReadingSkeleton v-else :label="t('loading')" />
    </article>
  </dialog>
</template>

<style scoped>
.timeline-modal {padding:0;width:min(36rem,94vw);max-height:85dvh;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;background:var(--color-background-base);color:var(--color-text-base);border:1px solid var(--color-border-base);}
.timeline-modal article {padding:1rem;}
.timeline-modal::backdrop {background:var(--color-backdrop);}
.event-heading {display:flex;align-items:center;justify-content:space-between;gap:1rem;}
.event-heading h2 {margin:0;min-width:0;}
</style>
