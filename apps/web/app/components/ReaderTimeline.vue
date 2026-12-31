<script setup lang="ts">
import ReaderEventDialog from '~/components/ReaderEventDialog.vue';
const eventDialog=ref<InstanceType<typeof ReaderEventDialog>|null>(null);
const {readerRoot}=useReaderScope();
import { publicAreaRoute, publicNodeRoute } from '~/utils/public-node-route';
import type { ReaderScreenNode } from '~/types/reader';
import { richContentExcerpt } from '~/utils/rich-content-tokenizer';
const { t } = useUiLocale();
import { compareEventsWithinPeriod, timelineYearIn, parseRelativeYear } from '@eternalia/contracts';

const props = defineProps<{ eventId?:string }>();
const route = useRoute();
const router = useRouter();
const seriesId = computed(() => String(route.params.id));
const { data: tree, pending, error, refresh, clear } = await useReaderFetch<ReaderScreenNode[]>('timeline',
  () => readerRoot.value+'/series/' + encodeURIComponent(seriesId.value) + '/screen/timeline/' + encodeURIComponent(seriesId.value),
);
const { revalidating } = usePublicReaderRevalidation([{ clear, refresh }]);
const series = computed(() => tree.value?.find(node =>
  node.kind === 'series' && node.id === seriesId.value,
));
// The bulk control records its own last operation; individual changes never alter it.
const allControl = ref(true);
const selectedPeriodIds = ref<string[] | null>(null);
const selectedBaseId = ref<string|null>(null);
const baseOpen=ref(false),baseQuery=ref(''),activeOption=ref(0);
const periods = computed(() => (tree.value ?? [])
  .filter(node => node.kind === 'periodization' && node.parentId === seriesId.value)
  .sort((a,b) => a.order-b.order || a.content.title.localeCompare(b.content.title,'ja') || a.id.localeCompare(b.id)));
const checkedIds=computed(()=>new Set(periods.value.filter(p=>selectedPeriodIds.value===null||selectedPeriodIds.value.includes(p.id)).map(p=>p.id)));
const visiblePeriods = computed(() => checkedIds.value.size===0 ? periods.value : periods.value.filter(p=>checkedIds.value.has(p.id)));
const displayBase=computed(()=>periods.value.find(p=>p.id===selectedBaseId.value) ??
  periods.value.find(p=>p.id===p.content.details.timelineBaseId) ?? null);
// The timeline projection already contains the reader-visible document and
// its ancestors. Require the whole canonical path before opening a deep link.
const direct = computed(() => {
  if (!props.eventId || !series.value) return null;
  const item=tree.value?.find(node=>node.kind==='event'&&node.id===props.eventId);
  if (!item || typeof item.content.body!=='string' || publicNodeRoute(tree.value??[],item.id)!==route.path) return null;
  const context=comparisonFor(item);
  return context?{ item,seriesId:seriesId.value,...context }:null;
});
const valid=computed(()=>!!series.value&&(!props.eventId||!!direct.value));
const unavailable=computed(()=>isPublicUnavailable(error.value)||(!error.value&&!valid.value));
if (import.meta.server) usePublicDocumentStatus(unavailable.value, error.value);
const hasContent=computed(()=>!error.value&&!pending.value&&!revalidating.value&&valid.value);

const eventQuery=ref('');
const eventName=computed(()=>eventQuery.value.trim().toLocaleLowerCase());
const baseOptions=computed(()=>periods.value.filter(p=>p.content.title.toLocaleLowerCase().includes(baseQuery.value.trim().toLocaleLowerCase())));
const baseOptionId=(id:string)=>'timeline-base-option-'+id;
function committedOption() {
  return Math.max(0, baseOptions.value.findIndex(p => p.id === displayBase.value?.id));
}
function openBase() {
  if (baseOpen.value) return;
  baseOpen.value = true;
  baseQuery.value = '';
  activeOption.value = committedOption();
}
function closeBase() { baseOpen.value = false; baseQuery.value = ''; }
function searchBase(value: string) {
  openBase();
  baseQuery.value = value;
  activeOption.value = value.trim() ? 0 : committedOption();
}
function moveBase(delta: number) {
  const wasOpen = baseOpen.value;
  openBase();
  const count = baseOptions.value.length;
  if (wasOpen && count) activeOption.value = (activeOption.value + delta + count) % count;
}
function chooseBase(id: string) { selectedBaseId.value = id; closeBase(); }
function onBaseKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return;
  switch (event.key) {
    case 'ArrowDown': moveBase(1); break;
    case 'ArrowUp': moveBase(-1); break;
    case 'Enter': {
      const option = baseOptions.value[activeOption.value];
      if (baseOpen.value && option) chooseBase(option.id);
      break;
    }
    case 'Escape': closeBase(); break;
    default: return;
  }
  event.preventDefault();
}

// The scroll container clips both axes. Keep the popup in the combobox's
// DOM subtree, but place it in the top layer so short tables do not clip it.
const baseInput = ref<HTMLInputElement | null>(null);
const basePanel = ref<HTMLElement | null>(null);
function placePanel() {
  const input = baseInput.value;
  const panel = basePanel.value;
  if (!input || !panel) return;
  const anchor = input.getBoundingClientRect();
  const view = window.visualViewport;
  const y = view?.offsetTop ?? 0;
  const x = view?.offsetLeft ?? 0;
  const height = view?.height ?? innerHeight;
  const width = view?.width ?? innerWidth;
  const edge = 8;
  const up = anchor.top - y - edge;
  const down = y + height - anchor.bottom - edge;
  const above = down < 220 && up > down;
  const space = Math.max(0, above ? up : down);
  const size = Math.max(0, Math.min(width - edge * 2, Math.max(anchor.width, 220)));
  Object.assign(panel.style, {
    visibility: anchor.bottom <= y || anchor.top >= y + height ? 'hidden' : 'visible',
    width: size + 'px',
    left: Math.max(x + edge, Math.min(x + width - edge - size, anchor.left)) + 'px',
    top: above ? 'auto' : anchor.bottom + 'px',
    bottom: above ? innerHeight - anchor.top + 'px' : 'auto',
    maxHeight: 'min(16rem, ' + space + 'px)',
  });
}
function exposeOption() {
  const panel = basePanel.value;
  const active = panel?.querySelector<HTMLElement>('.active-option');
  if (!panel || !active) return;
  const row = active.getBoundingClientRect();
  const start = panel.getBoundingClientRect().top + panel.clientTop;
  const delta = row.height > panel.clientHeight
    ? row.top - start + (row.height - panel.clientHeight) / 2
    : row.top < start ? row.top - start : Math.max(0, row.bottom - start - panel.clientHeight);
  if (delta) panel.scrollBy({ top: delta, behavior: 'instant' });
}
watch(basePanel, (panel, _, cleanup) => {
  if (!panel) return;
  panel.showPopover?.();
  placePanel();
  exposeOption();
  const view = window.visualViewport;
  const resize = () => { placePanel(); exposeOption(); };
  // Reflow and page movement change the available height. Scrolling the
  // list itself must stay free so people can browse by touch.
  const scroll = (event: Event) => { if (event.target !== panel) resize(); };
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', scroll, true);
  view?.addEventListener('resize', resize);
  view?.addEventListener('scroll', scroll);
  cleanup(() => {
    window.removeEventListener('resize', resize);
    window.removeEventListener('scroll', scroll, true);
    view?.removeEventListener('resize', resize);
    view?.removeEventListener('scroll', scroll);
  });
}, { flush: 'post' });
watch([activeOption, baseOptions], exposeOption, { flush: 'post' });

function exposeLink(event: FocusEvent) {
  const link = event.target;
  const region = event.currentTarget;
  if (!(link instanceof HTMLAnchorElement) || !(region instanceof HTMLElement) ||
      !link.matches(':focus-visible')) return;
  requestAnimationFrame(() => revealLink(link,region));
}
function revealLink(link:HTMLAnchorElement,region:HTMLElement){
    if (document.activeElement !== link) return;
    const year = link.closest('tr')?.querySelector('th:first-child');
    if (!year) return;
    link.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const left = Math.max(region.getBoundingClientRect().left, year.getBoundingClientRect().right);
    const offset = link.getBoundingClientRect().left - left - 3;
    if (offset < 0) region.scrollBy({ left: offset, behavior: 'instant' });
}

function setAll(checked:boolean){allControl.value=checked;selectedPeriodIds.value=checked?null:[];}
watch(seriesId,()=>{setAll(true);selectedBaseId.value=null;eventQuery.value='';closeBase();});
const visibleIds = computed(() => new Set(visiblePeriods.value.map(period => period.id)));
const eventOverviews = computed(() => new Map((tree.value??[]).filter(n=>n.kind==='event').map(n=>[n.id,richContentExcerpt(n.content.body??'')])));
function selectPeriod(id:string, checked:boolean) {
  const next = new Set(checkedIds.value);
  if (checked) next.add(id); else next.delete(id);
  selectedPeriodIds.value = [...next];
}

/** Only the already-filtered public tree is used. Rows exist only for years
 * with a convertible event in the selected periods. */
const comparison = computed(() => {
  const events = new Map<string,ReaderScreenNode[]>();
  const name=eventName.value;
  let count=0;
  for (const node of tree.value ?? []) {
    if (node.kind !== 'event' || !node.parentId || !visibleIds.value.has(node.parentId)) continue;
    if (name && !node.content.title.toLocaleLowerCase().includes(name)) continue;
    count++;
    const group = events.get(node.parentId) ?? [];
    group.push(node);
    events.set(node.parentId,group);
  }
  const dated = new Map<string,Map<string,ReaderScreenNode[]>>();
  const unplaced: {period:ReaderScreenNode;events:ReaderScreenNode[]}[] = [];
  for (const period of visiblePeriods.value) {
    const other:ReaderScreenNode[] = [];
    for (const event of (events.get(period.id) ?? []).sort(compareEventsWithinPeriod)) {
      const year = timelineYearIn(period.content.details.relativeYears,event.content.details.year);
      if (year === null) { other.push(event); continue; }
      const cells = dated.get(year) ?? new Map<string,ReaderScreenNode[]>();
      const cell = cells.get(period.id) ?? [];
      cell.push(event);
      cells.set(period.id,cell);
      dated.set(year,cells);
    }
    if (other.length) unplaced.push({period,events:other});
  }
  const rows = [...dated].sort(([a],[b]) => BigInt(a)<BigInt(b) ? -1 : BigInt(a)>BigInt(b) ? 1 : 0)
    .map(([year,cells]) => ({year,cells}));
  return {rows,unplaced,count};
});
function localYear(internalYear:string,period:ReaderScreenNode):string {
  const offset = parseRelativeYear(period.content.details.relativeYears);
  return offset === null ? '—' : String(BigInt(internalYear)-BigInt(offset));
}
const scrollArea=ref<HTMLElement|null>(null);
function comparisonFor(item:ReaderScreenNode){
  const period=periods.value.find(n=>n.id===item.parentId);
  const base=displayBase.value;
  if(!base||!period)return null;
  const year=timelineYearIn(period.content.details.relativeYears,item.content.details.year);
  return {period:period.content.title,base:base.content.title,year:year===null?'—':localYear(year,base)};
}
function showEvent(item:ReaderScreenNode,e:MouseEvent){
  const context=comparisonFor(item);
  if(context)void eventDialog.value?.show(e,item,seriesId.value,scrollArea.value,context);
}

// Store view controls on the timeline entry as well as its detail entry.
// The body and comparison always come from the current reader projection.
const initialDocument=useNuxtApp().isHydrating;
function rememberTimeline(){
  const view={
    path:route.fullPath, all:allControl.value, ids:selectedPeriodIds.value?.slice()??null,
    base:selectedBaseId.value, query:eventQuery.value, y:window.scrollY,
    top:scrollArea.value?.scrollTop??0, left:scrollArea.value?.scrollLeft??0,
  };
  history.replaceState({...history.state,eternaliaTimeline:view},'');
}
function replayEvent(){
  const state=history.state;
  if(props.eventId||!state?.eternaliaTimelineEvent||state.eternaliaTimeline?.path!==route.fullPath)return;
  const item=tree.value?.find(n=>n.kind==='event'&&n.id===state.eternaliaEvent);
  if(!item||typeof item.content.body!=='string')return;
  const context=comparisonFor(item);
  const opener=document.getElementById('timeline-event-'+item.id)??scrollArea.value;
  if(context&&opener)void eventDialog.value?.present(opener,item,seriesId.value,scrollArea.value,context);
}
onMounted(async()=>{
  if(props.eventId)return;
  window.addEventListener('popstate',replayEvent);
  const view=history.state?.eternaliaTimeline;
  if(view?.path!==route.fullPath)return;
  // A normal reload of the closed timeline must still start unfiltered.
  const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
  if(initialDocument&&!history.state.eternaliaTimelineEvent&&navigation?.type==='reload')return;
  allControl.value=view.all;
  selectedPeriodIds.value=view.ids;
  selectedBaseId.value=view.base;
  eventQuery.value=view.query;
  await nextTick();
  scrollArea.value?.scrollTo({top:view.top,left:view.left,behavior:'instant'});
  window.scrollTo({top:view.y,behavior:'instant'});
  replayEvent();
});
onBeforeUnmount(()=>window.removeEventListener('popstate',replayEvent));

// A deep link has no opener or synthetic history entry. Replace only that
// detail URL, then bring the corresponding link into view on the timeline.
function closeDirect(){
  if(!direct.value)return;
  void router.replace({path:publicAreaRoute(seriesId.value,'timeline'),query:route.query,
    state:{readerEventFocus:direct.value.item.id}});
}
onMounted(()=>{
  if(props.eventId||!history.state?.readerEventFocus)return;
  const {readerEventFocus,...state}=history.state;
  history.replaceState(state,'');
  const link=document.getElementById('timeline-event-'+readerEventFocus);
  if(!(link instanceof HTMLAnchorElement))return;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!link.isConnected)return;
    link.focus({preventScroll:true});
    link.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    if(scrollArea.value?.contains(link))revealLink(link,scrollArea.value);
  }));
});
</script>

<template>
  <div>
    <TopicPath :items="hasContent?[
      { label: t('home'), to: '/' },
      { label: series?.content.title ?? t('readerKindSeries'), to: '/series/' + seriesId },
      { label: t('timeline') },
    ]:[{label:t('home'),to:'/'}]" />
    <ReaderPanel>
      <ReadingSkeleton v-if="revalidating || pending" :label="t('readerLoadingTimeline')" />
      <div v-else-if="error || !valid" role="alert">
        <PageTitle :title="t(unavailable?'readerErrorNotPublic':'readerLoadFailure')" />
        <ActionButton v-if="!unavailable" variant="solid" @click="refresh()">{{ t('retry') }}</ActionButton>
      </div>
      <template v-else>
        <PageTitle :title="t('timeline')">
          <template #actions>
            <AuthorCreateLink kind="periodization" :parent-id="seriesId" :series-id="seriesId" :label="t('studioNewPeriodization')" />
          </template>
        </PageTitle>
        <p v-if="!periods.length">{{ t('readerNoPeriods') }}</p>
        <p v-else-if="!displayBase" role="alert">{{ t('readerLoadFailure') }}</p>
        <template v-else>
          <div class="event-filter">
            <label><i class="bi bi-search filter-icon" aria-hidden="true" />{{ t('readerEventName') }}
              <input type="search" v-model="eventQuery" />
            </label>
            <span v-if="eventName" role="status" class="note">{{ t('readerResultCount') }}：{{ comparison.count }}</span>
          </div>
          <fieldset class="period-filter">
            <legend>{{ t('readerPeriodFilter') }}</legend>
            <div class="period-filter-actions">
              <label><input type="checkbox" :checked="allControl" @change="setAll(($event.target as HTMLInputElement).checked)" />{{ t('readerAllPeriods') }}</label>
            </div>
            <div class="period-options">
              <label v-for="period in periods" :key="period.id">
                <input type="checkbox" :value="period.id" :checked="checkedIds.has(period.id)"
                  @change="selectPeriod(period.id,($event.target as HTMLInputElement).checked)" />
                <span>{{ period.content.title }}</span>
              </label>
            </div>
          </fieldset>
          <template v-if="displayBase">
            <h2 class="section-heading">{{ t('readerTimelineComparison') }}</h2>
            <p class="note">{{ t('readerTimelineComparisonNote') }}</p>
            <p v-if="!comparison.rows.length&&(!eventName||comparison.unplaced.length)" role="status">{{ t(comparison.unplaced.length?'readerNoComparableTimelineEvents':'readerNoTimelineEvents') }}</p>
            <div ref="scrollArea" class="timeline-scroll" tabindex="0" @focusin="exposeLink" role="region" :aria-label="t('readerTimelineComparison')">
              <table class="timeline-comparison" :style="{minWidth: (9+visiblePeriods.length*11)+'rem'}">
                <colgroup><col class="common-year-column" /><col v-for="period in visiblePeriods" :key="period.id" /></colgroup>
                <thead><tr>
                  <th scope="col">
                    <div class="timeline-base-select">
                      <label for="timeline-base-input">{{ t('readerTimelineDisplayBase') }}</label>
                      <input ref="baseInput" id="timeline-base-input" type="text" role="combobox" aria-autocomplete="list"
                        :aria-expanded="baseOpen&&baseOptions.length>0" :aria-controls="baseOpen&&baseOptions.length?'timeline-base-options':undefined"
                        :aria-activedescendant="baseOpen&&baseOptions[activeOption]?baseOptionId(baseOptions[activeOption]!.id):undefined"
                        :value="baseOpen?baseQuery:displayBase.content.title"
                        @focus="openBase" @click="openBase" @input="searchBase(($event.target as HTMLInputElement).value)"
                        @keydown="onBaseKeydown" @blur="closeBase" />
                      <div v-if="baseOpen" ref="basePanel" class="timeline-base-options" popover="manual"
                        :id="baseOptions.length?'timeline-base-options':undefined"
                        :role="baseOptions.length?'listbox':'status'"
                        :aria-label="baseOptions.length?t('readerTimelineDisplayBase'):undefined">
                        <div v-if="!baseOptions.length">{{ t('readerTimelineNoBaseMatch') }}</div>
                        <div v-for="(candidate,i) in baseOptions" :id="baseOptionId(candidate.id)" :key="candidate.id" role="option"
                          :aria-selected="candidate.id===displayBase.id" :class="{'active-option':i===activeOption}"
                          @mousedown.prevent @click="chooseBase(candidate.id)">{{ candidate.content.title }}</div>
                      </div>
                    </div>
                  </th>
                  <th v-for="period in visiblePeriods" :key="period.id" scope="col">
                    <NuxtLink :to="publicNodeRoute(tree??[],period.id)??'#'">{{ period.content.title }}</NuxtLink>
                  </th>
                </tr></thead>
                <tbody>
                <tr v-if="!comparison.rows.length" class="timeline-empty-row"><th scope="row"></th><td v-for="period in visiblePeriods" :key="period.id"></td></tr>
                <tr v-for="row in comparison.rows" :key="row.year">
                  <th scope="row">{{ localYear(row.year,displayBase) }}</th>
                  <td v-for="period in visiblePeriods" :key="period.id">
                    <span class="timeline-year-accessible">{{ t('readerRelativeYear') }} {{ localYear(row.year,period) }}</span>
                    <span class="note event-year" aria-hidden="true">{{ localYear(row.year,period) }}</span>
                    <ul v-if="row.cells.get(period.id)?.length" class="event-list">
                      <li v-for="event in row.cells.get(period.id)" :key="event.id">
                        <a :id="'timeline-event-'+event.id" :href="publicNodeRoute(tree??[],event.id)??'#'" aria-haspopup="dialog" @click="showEvent(event,$event)">{{ event.content.title }}</a>
                        <p v-if="eventOverviews.get(event.id)" class="event-overview">{{ eventOverviews.get(event.id) }}</p>
                      </li>
                    </ul>
                  </td>
                </tr></tbody>
              </table>
            </div>
            <ReaderEventDialog ref="eventDialog" :initial="direct" @before-open="rememberTimeline" @dismiss-direct="closeDirect" />
            <section v-if="comparison.unplaced.length"  class="timeline-unplaced">
              <h2 class="section-heading">{{ t('readerUnplacedTimeline') }}</h2>
              <section v-for="group in comparison.unplaced" :key="group.period.id" class="period-group">
                <h3 class="section-heading">{{ group.period.content.title }}</h3>
                <ol class="event-list">
                  <li v-for="event in group.events" :key="event.id">
                    <span v-if="event.content.details.year?.trim()" class="note event-year">
                      {{ t('readerRelativeYear') }} {{ event.content.details.year }}
                    </span>
                    <a :id="'timeline-event-'+event.id" :href="publicNodeRoute(tree??[],event.id)??'#'" aria-haspopup="dialog" @click="showEvent(event,$event)">{{ event.content.title }}</a>
                    <p v-if="eventOverviews.get(event.id)" class="event-overview">{{ eventOverviews.get(event.id) }}</p>
                  </li>
                </ol>
              </section>
            </section>
          </template>
        </template>
      </template>
    </ReaderPanel>
  </div>
</template>

<style scoped>
.event-filter { display:flex; flex-wrap:wrap; align-items:end; gap:var(--space-field-group-gap); }
.event-filter label { width:min(100%,24rem); }
.event-filter .note { line-height:var(--size-action-min); }
.period-filter { min-width:0; border:0; margin:1.25rem 0; padding:0; }
.period-filter legend { font-weight:600; margin-bottom:.5rem; }
.period-filter-actions,.period-options { display:flex; flex-wrap:wrap; gap:.5rem; }
.period-options { margin-top:.5rem; }
.period-options label { display:flex; align-items:center; gap:.5rem; min-width:0; padding:.5rem .375rem; min-height:2.75rem; border:1px solid var(--color-border-base); border-radius:var(--radius-input); cursor:pointer; }
.period-options span { overflow-wrap:anywhere; }
.period-options input { flex:none; }
.timeline-scroll { container-type:inline-size; max-width:100%; overflow-x:auto; border:1px solid var(--color-border-base); border-radius:var(--radius-panel); }
.timeline-comparison { width:100%; table-layout:fixed; border-collapse:separate; border-spacing:0; }
/* Leave room for a focused link even when the sticky column would be
   wider than the reader panel at the user's preferred text size. */
.timeline-comparison .common-year-column { width:min(9rem, 48cqi); }
@container (width < 18.75rem) {
  .timeline-comparison tr > th:first-child,
  .timeline-comparison .timeline-base-select input { padding-inline:min(3cqi,.375rem); }
}
.timeline-base-select { position:relative; min-width:0; }
.timeline-base-select label { display:block; font-size:var(--font-size-s); }
.timeline-base-select input { width:100%; min-width:0; box-sizing:border-box; }
.timeline-base-options { position:fixed; inset:auto; margin:0; padding:0; box-sizing:border-box; color:inherit; overscroll-behavior:contain; background:var(--color-background-input); border:1px solid var(--color-border-base); z-index:5; max-height:16rem; overflow-y:auto; }
.timeline-base-options[role=status] { padding:.5rem; }
.timeline-base-options [role=option] { padding:.5rem; cursor:pointer; overflow-wrap:anywhere; }
.timeline-base-options .active-option { outline:2px solid currentColor; outline-offset:-2px; }
.timeline-empty-row th,.timeline-empty-row td { height:3rem; }
.timeline-comparison th,.timeline-comparison td { padding:.75rem .375rem; text-align:start; vertical-align:top; overflow-wrap:anywhere; border:1px solid var(--color-border-base); }
.timeline-comparison thead th,.timeline-comparison tbody th { background:var(--color-background-input); }
.timeline-comparison th:first-child { position:sticky; inset-inline-start:0; z-index:1; border-inline-end:1px solid var(--color-border-base); }
.timeline-comparison thead th { position:sticky; top:0; z-index:2; }
.timeline-comparison thead th:first-child { z-index:3; }
.timeline-comparison tbody tr:last-child>* { border-bottom:0; }
.period-group { margin-block:1.5rem 2rem; }
.event-list { list-style:none; padding:0; margin:0; }
.event-list li+li { border-top:1px solid var(--color-border-base); }
.event-list a,.timeline-comparison th a { display:block; padding:.6rem 0; overflow-wrap:anywhere; }
.event-year { display:block; margin-bottom:.25rem; }
/* Expose the localized year in reading order without adding a repeated visible
 * label to each numeric cell or naming a generic span through ARIA. */
.timeline-comparison td { position:relative; }
.timeline-year-accessible { position:absolute; inset-block-start:0; inset-inline-start:0; width:1px; height:1px; padding:0; margin:0; overflow:hidden; clip:rect(0,0,0,0); clip-path:inset(50%); white-space:nowrap; border:0; }
.event-overview { margin:0 0 .6rem; font-size:var(--font-size-s); color:var(--color-text-note); overflow-wrap:anywhere; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; overflow:hidden; }
</style>
