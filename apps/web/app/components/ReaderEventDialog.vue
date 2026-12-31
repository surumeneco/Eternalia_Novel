<script setup lang="ts">
import { parseRelativeYear } from '@eternalia/contracts';
import type { ReaderScreenNode } from '~/types/reader';
import { publicAreaRoute, publicNodeRoute } from '~/utils/public-node-route';

type Comparison = { period:string; base:string; year:string };
type Detail = Comparison & { item:ReaderScreenNode; seriesId:string };
const props=defineProps<{initial?:Detail|null}>();
const emit=defineEmits<{dismissDirect:[]; beforeOpen:[]}>();
const { t }=useUiLocale();
const { readerRoot,checkReaderResponse }=useReaderScope();
const route=useRoute();
const titleId=useId();
const dialog=ref<HTMLDialogElement|null>(null);
const detail=shallowRef<Detail|null>(props.initial??null);
const interactive=ref(!props.initial);
const periodPath=computed(()=>detail.value&&detail.value.item.parentId
  ? publicAreaRoute(detail.value.seriesId,'timeline')+'/periods/'+encodeURIComponent(detail.value.item.parentId):null);
const failure=ref<'readerErrorNotPublic'|'readerLoadFailure'|null>(null);
const selected=ref(props.initial?.item.id??'');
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
  if (props.initial) emit('dismissDirect');
  else if (selected.value && history.state?.eternaliaEvent===selected.value) history.back();
  else restore();
}
onMounted(async()=>{
  // The server's ordinary link works even without JavaScript. Render the close
  // button before opening the modal so native focus moves to that button.
  if (!props.initial) return;
  interactive.value=true;
  await nextTick();
  if (dialog.value) {
    dialog.value.close();
    dialog.value.showModal();
  }
});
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
    detail.value={item,seriesId,period:period.content.title,base:item.content.details.timelineBaseTitle??'—',
      year:item.content.details.timelineBaseYear??'—'};
  } catch(error){
    if(!controller.signal.aborted)failure.value=isPublicUnavailable(error)?'readerErrorNotPublic':'readerLoadFailure';
  }
}

function show(e:MouseEvent,node:ReaderScreenNode,seriesId:string,area?:HTMLElement|null,comparison?:Comparison){
  if(node.kind!=='event'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();
  if(selected.value)return;
  emit('beforeOpen');
  history.pushState({...history.state,eternaliaEvent:node.id,eternaliaTimelineEvent:!!comparison},'',location.href);
  return present(e.currentTarget as HTMLElement,node,seriesId,area,comparison);
}
// Replaying an existing history entry must not append a new one.
async function present(opener:HTMLElement,node:ReaderScreenNode,seriesId:string,area?:HTMLElement|null,comparison?:Comparison){
  if(selected.value)return;
  const top=area?.scrollTop??0,left=area?.scrollLeft??0,y=window.scrollY;
  restorePosition=()=>{
    if(!opener.isConnected||selected.value)return;
    area?.scrollTo({left,top,behavior:'instant'});
    window.scrollTo({top:y,behavior:'instant'});
    opener.focus({preventScroll:true});
  };
  selected.value=node.id;
  window.addEventListener('popstate',restore);
  if (comparison) detail.value={item:node,seriesId,...comparison};
  else void load(node,seriesId);
  await nextTick();
  if(selected.value===node.id)dialog.value?.showModal();
}
defineExpose({ show, present });
</script>

<template>
  <dialog v-if="selected" ref="dialog" :open="!!initial" class="timeline-modal" :aria-labelledby="titleId"
    @cancel.prevent="dismiss" @click.self="dismiss">
    <article>
      <div class="event-heading">
        <h2 :id="titleId">{{ detail?.item.content.title ?? t('readerKindEvent') }}</h2>
        <AuthorEditLink v-if="detail" :title="detail.item.content.title" :item-id="detail.item.id"
          item-kind="event" :series-id="detail.seriesId" :parent-id="detail.item.parentId" />
        <ActionButton v-if="initial && !interactive" icon :href="publicAreaRoute(initial.seriesId,'timeline')"
          :aria-label="t('readerBackToTimeline')"><i class="bi bi-x-lg" aria-hidden="true" /></ActionButton>
        <ActionButton v-else icon :aria-label="t('close')" autofocus @click="dismiss"><i class="bi bi-x-lg" aria-hidden="true" /></ActionButton>
      </div>
      <template v-if="detail">
        <RecentUpdateDates :item="detail.item" />
        <dl class="timeline-detail-years">
          <div>
            <dt class="timeline-detail-period">
              <NuxtLink v-if="periodPath&&periodPath!==route.path" :to="periodPath">{{ detail.period }}</NuxtLink>
              <template v-else>{{ detail.period }}</template>
              <span class="visually-hidden">{{ t('readerTimelineLocalYear') }}</span>
            </dt>
            <dd>{{ parseRelativeYear(detail.item.content.details.year)??'—' }}</dd>
          </div>
          <div>
            <dt>{{ detail.base }}<span class="visually-hidden">{{ t('readerTimelineBaseYear') }}</span></dt>
            <dd>{{ detail.year }}</dd>
          </div>
        </dl>
        <RichContent :source="detail.item.content.body??''" />
      </template>
      <p v-else-if="failure" role="alert">{{ t(failure) }}</p>
      <ReadingSkeleton v-else :label="t('loading')" />
    </article>
  </dialog>
</template>

<style scoped>
.timeline-modal {padding:0;width:min(36rem,94vw);max-height:85dvh;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;background:var(--color-background-base);color:var(--color-text-base);border:1px solid var(--color-border-base);}
/* A server-rendered deep link must also open above the timeline. Keep
   positioning independent of the last-child spacing of the calling panel. */
.timeline-modal[open] {position:fixed;inset:0;margin:auto;z-index:81;}
.timeline-modal article {padding:1rem .5rem;}
.timeline-detail-years {margin-block:1rem;}
.timeline-detail-years div {display:flex;align-items:baseline;gap:var(--space-action-gap);}
.timeline-detail-years dt {min-width:0;}
.timeline-detail-years dd {margin:0;flex:none;}
.timeline-detail-years dd::before {content:"-";margin-inline-end:var(--space-action-gap);}
.timeline-modal::backdrop {background:var(--color-backdrop);}
.event-heading {display:flex;align-items:center;gap:var(--space-action-gap);}
.event-heading h2 {margin:0;min-width:0;flex:1;}
</style>
