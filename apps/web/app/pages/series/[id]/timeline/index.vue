<script setup lang="ts">
import { publicNodeRoute } from '~/utils/public-node-route';
import type { ReaderScreenNode } from '~/types/reader';
import { richContentExcerpt } from '~/utils/rich-content-tokenizer';
const { t } = useUiLocale();
import { compareEventsWithinPeriod, commonTimelineYear, parseRelativeYear } from '@eternalia/contracts';

const route = useRoute();
const seriesId = computed(() => String(route.params.id));
const { data: tree, pending, error, refresh, clear } = await useFetch<ReaderScreenNode[]>(
  () => '/api/public/series/' + encodeURIComponent(seriesId.value) + '/screen/timeline/' + encodeURIComponent(seriesId.value),
);
const { revalidating } = usePublicReaderRevalidation([{ clear, refresh }]);
const series = computed(() => tree.value?.find(node =>
  node.kind === 'series' && node.id === seriesId.value,
));
const unavailable=computed(()=>isPublicUnavailable(error.value)||(!error.value&&!series.value));
const hasContent=computed(()=>!error.value&&!pending.value&&!revalidating.value&&!!series.value);
// null means all currently public periods. An explicitly empty set is not all.
const selectedPeriodIds = ref<string[] | null>(null);
const periods = computed(() => (tree.value ?? [])
  .filter(node => node.kind === 'periodization' && node.parentId === seriesId.value)
  .sort((a,b) => a.order-b.order || a.content.title.localeCompare(b.content.title,'ja') || a.id.localeCompare(b.id)));
const visiblePeriods = computed(() => {
  const ids = selectedPeriodIds.value;
  return ids === null ? periods.value : periods.value.filter(period => ids.includes(period.id));
});
const visibleIds = computed(() => new Set(visiblePeriods.value.map(period => period.id)));
const eventOverviews = computed(() => new Map((tree.value??[]).filter(n=>n.kind==='event').map(n=>[n.id,richContentExcerpt(n.content.body??'')])));
function selectPeriod(id:string, checked:boolean) {
  const next = new Set(visibleIds.value);
  if (checked) next.add(id); else next.delete(id);
  selectedPeriodIds.value = [...next];
}

/** Only the already-filtered public tree is used. Rows exist only for years
 * with a convertible event in the selected periods. */
const comparison = computed(() => {
  const events = new Map<string,ReaderScreenNode[]>();
  for (const node of tree.value ?? []) {
    if (node.kind !== 'event' || !node.parentId || !visibleIds.value.has(node.parentId)) continue;
    const group = events.get(node.parentId) ?? [];
    group.push(node);
    events.set(node.parentId,group);
  }
  const dated = new Map<number,Map<string,ReaderScreenNode[]>>();
  const unplaced: {period:ReaderScreenNode;events:ReaderScreenNode[]}[] = [];
  for (const period of visiblePeriods.value) {
    const other:ReaderScreenNode[] = [];
    for (const event of (events.get(period.id) ?? []).sort(compareEventsWithinPeriod)) {
      const year = commonTimelineYear(period.content.details.relativeYears,event.content.details.year);
      if (year === null) { other.push(event); continue; }
      const cells = dated.get(year) ?? new Map<string,ReaderScreenNode[]>();
      const cell = cells.get(period.id) ?? [];
      cell.push(event);
      cells.set(period.id,cell);
      dated.set(year,cells);
    }
    if (other.length) unplaced.push({period,events:other});
  }
  const rows = [...dated].sort(([a],[b]) => a<b ? -1 : a>b ? 1 : 0)
    .map(([year,cells]) => ({year,cells}));
  return {rows,unplaced};
});
function localYear(commonYear:number,period:ReaderScreenNode):string {
  const offset = parseRelativeYear(period.content.details.relativeYears);
  // C and R are safe integers separately. Their difference can exceed that
  // range, so render its exact integer without binary64 rounding.
  return offset === null ? '—' : String(BigInt(commonYear)-BigInt(offset));
}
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
      <div v-else-if="error || !series" role="alert">
        <PageTitle :title="t(unavailable?'readerErrorNotPublic':'readerLoadFailure')" />
        <button v-if="!unavailable" type="button" class="inline-action" @click="refresh()">{{ t('retry') }}</button>
      </div>
      <template v-else>
        <PageTitle :title="series.content.title + ' — ' + t('timeline')">
          <template #actions>
            <AuthorEditLink :item-id="series.id" item-kind="series" :series-id="seriesId" area="timeline" />
            <AuthorCreateLink kind="periodization" :parent-id="seriesId" :series-id="seriesId" :label="t('studioNewPeriodization')" />
          </template>
        </PageTitle>
        <p v-if="!periods.length">{{ t('readerNoPeriods') }}</p>
        <template v-else>
          <fieldset class="period-filter">
            <legend>{{ t('readerPeriodFilter') }}</legend>
            <div class="period-filter-actions">
              <button type="button" class="inline-action" :disabled="visiblePeriods.length===periods.length" @click="selectedPeriodIds=null">{{ t('readerAllPeriods') }}</button>
              <button type="button" class="inline-action" :disabled="!visiblePeriods.length" @click="selectedPeriodIds=[]">{{ t('readerClearPeriods') }}</button>
            </div>
            <div class="period-options">
              <label v-for="period in periods" :key="period.id">
                <input type="checkbox" :value="period.id" :checked="visibleIds.has(period.id)"
                  @change="selectPeriod(period.id,($event.target as HTMLInputElement).checked)" />
                <span>{{ period.content.title }}</span>
              </label>
            </div>
          </fieldset>
          <p v-if="!visiblePeriods.length" role="status">{{ t('readerChoosePeriods') }}</p>
          <template v-else>
            <h2 class="section-heading">{{ t('readerTimelineComparison') }}</h2>
            <p v-if="comparison.rows.length" class="note">{{ t('readerTimelineComparisonNote') }}</p>
            <div v-if="comparison.rows.length" class="timeline-scroll" tabindex="0" role="region" :aria-label="t('readerTimelineComparison')">
              <table class="timeline-comparison" :style="{minWidth: (6+visiblePeriods.length*11)+'rem'}">
                <colgroup><col class="common-year-column" /><col v-for="period in visiblePeriods" :key="period.id" /></colgroup>
                <thead><tr>
                  <th scope="col">{{ t('readerCommonYear') }}</th>
                  <th v-for="period in visiblePeriods" :key="period.id" scope="col">
                    <NuxtLink :to="publicNodeRoute(tree??[],period.id)??'#'">{{ period.content.title }}</NuxtLink>
                  </th>
                </tr></thead>
                <tbody><tr v-for="row in comparison.rows" :key="row.year">
                  <th scope="row">{{ row.year }}</th>
                  <td v-for="period in visiblePeriods" :key="period.id">
                    <span class="note event-year" :aria-label="t('readerRelativeYear')+' '+localYear(row.year,period)">{{ localYear(row.year,period) }}</span>
                    <ul v-if="row.cells.get(period.id)?.length" class="event-list">
                      <li v-for="event in row.cells.get(period.id)" :key="event.id">
                        <NuxtLink :to="publicNodeRoute(tree??[],event.id)??'#'">{{ event.content.title }}</NuxtLink>
                        <p v-if="eventOverviews.get(event.id)" class="event-overview">{{ eventOverviews.get(event.id) }}</p>
                      </li>
                    </ul>
                  </td>
                </tr></tbody>
              </table>
            </div>
            <template v-else>
              <p role="status">{{ t(comparison.unplaced.length?'readerNoComparableTimelineEvents':'readerNoTimelineEvents') }}</p>
              <ul class="event-list">
                <li v-for="period in visiblePeriods" :key="period.id">
                  <NuxtLink :to="publicNodeRoute(tree??[],period.id)??'#'">{{ period.content.title }}</NuxtLink>
                </li>
              </ul>
            </template>
            <section v-if="comparison.unplaced.length" class="timeline-unplaced">
              <h2 class="section-heading">{{ t('readerUnplacedTimeline') }}</h2>
              <section v-for="group in comparison.unplaced" :key="group.period.id" class="period-group">
                <h3 class="section-heading">{{ group.period.content.title }}</h3>
                <ol class="event-list">
                  <li v-for="event in group.events" :key="event.id">
                    <span v-if="event.content.details.year?.trim()" class="note event-year">
                      {{ t('readerRelativeYear') }} {{ event.content.details.year }}
                    </span>
                    <NuxtLink :to="publicNodeRoute(tree??[],event.id)??'#'">{{ event.content.title }}</NuxtLink>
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
.period-filter { min-width:0; border:0; margin:1.25rem 0; padding:0; }
.period-filter legend { font-weight:600; margin-bottom:.5rem; }
.period-filter-actions,.period-options { display:flex; flex-wrap:wrap; gap:.5rem; }
.period-options { margin-top:.5rem; }
.period-options label { display:flex; align-items:center; gap:.5rem; min-width:0; padding:.5rem .75rem; min-height:2.75rem; border:1px solid var(--color-border-base); border-radius:var(--radius-input); cursor:pointer; }
.period-options span { overflow-wrap:anywhere; }
.period-options input { flex:none; }
.timeline-scroll { max-width:100%; overflow-x:auto; border:1px solid var(--color-border-base); border-radius:var(--radius-panel); }
.timeline-scroll:focus-visible { outline:2px solid var(--color-border-base); outline-offset:2px; }
.timeline-comparison { width:100%; table-layout:fixed; border-collapse:separate; border-spacing:0; }
.timeline-comparison .common-year-column { width:6rem; }
.timeline-comparison th,.timeline-comparison td { padding:.75rem; text-align:start; vertical-align:top; overflow-wrap:anywhere; border-bottom:1px solid var(--color-border-base); }
.timeline-comparison td+td,.timeline-comparison th+th { border-inline-start:1px solid var(--color-border-base); }
.timeline-comparison thead th,.timeline-comparison tbody th { background:var(--color-background-input,#fff); }
.timeline-comparison th:first-child { position:sticky; inset-inline-start:0; z-index:1; border-inline-end:1px solid var(--color-border-base); }
.timeline-comparison thead th { position:sticky; top:0; z-index:2; }
.timeline-comparison thead th:first-child { z-index:3; }
.timeline-comparison tbody tr:last-child>* { border-bottom:0; }
.period-group { margin-block:1.5rem 2rem; }
.event-list { list-style:none; padding:0; margin:0; }
.event-list li+li { border-top:1px solid var(--color-border-base); }
.event-list a,.timeline-comparison th a { display:block; padding:.6rem 0; overflow-wrap:anywhere; }
.event-year { display:block; margin-bottom:.25rem; }
.event-overview { margin:0 0 .6rem; font-size:var(--font-size-s); color:var(--color-text-note); overflow-wrap:anywhere; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; overflow:hidden; }
</style>
