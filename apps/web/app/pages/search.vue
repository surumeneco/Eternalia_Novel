<script setup lang="ts">
import ReaderEventDialog from '~/components/ReaderEventDialog.vue';
const eventDialog=ref<InstanceType<typeof ReaderEventDialog>|null>(null);
const {readerRoot,checkReaderResponse}=useReaderScope();
import type { ReaderKind, ReaderNode } from '~/types/reader';
import { richContentExcerpt } from '~/utils/rich-content-tokenizer';
import { publicNodeRoute } from '~/utils/public-node-route';
import { isPublicUnavailable } from '~/composables/usePublicReaderRevalidation';

type Domain = 'all' | 'stories' | 'tips' | 'dictionaries' | 'timeline';
type SortOrder = 'recent' | 'title';
const { t, language } = useUiLocale();
const route = useRoute();
const router = useRouter();
const selectedSeriesId = computed(() => typeof route.query.series === 'string' ? route.query.series : '');
function filtersFromUrl(values: typeof route.query): { query: string; domain: Domain; sort: SortOrder } {
  const domain = values.domain;
  const sort = values.sort;
  return {
    query: typeof values.q === 'string' ? values.q : '',
    domain: domain === 'stories' || domain === 'tips' || domain === 'dictionaries' || domain === 'timeline' ? domain : 'all',
    sort: sort === 'title' ? sort : 'recent',
  };
}
const initialFilters = filtersFromUrl(route.query);
const query = ref(initialFilters.query);
const domain = ref<Domain>(initialFilters.domain);
const sortOrder = ref<SortOrder>(initialFilters.sort);
// Keep a single browser history entry for the current search; returning from
// a result or loading its URL restores the same conditions. Never carry a
// series' controls to another route or push history on each keystroke.
watch(() => router.currentRoute.value, next => {
  if (next.path !== '/search') return;
  const filters = filtersFromUrl(next.query);
  query.value = filters.query;
  domain.value = filters.domain;
  sortOrder.value = filters.sort;
}, { flush: 'sync' });
watch([query, domain, sortOrder], () => {
  const current = router.currentRoute.value;
  if (current.path !== '/search' || typeof current.query.series !== 'string' || !current.query.series) return;
  const prior = filtersFromUrl(current.query);
  if (prior.query === query.value && prior.domain === domain.value && prior.sort === sortOrder.value) return;
  void router.replace({ path: '/search', query: {
    ...current.query,
    q: query.value || undefined,
    domain: domain.value === 'all' ? undefined : domain.value,
    sort: sortOrder.value === 'recent' ? undefined : sortOrder.value,
  } });
}, { flush: 'post' });
const domains = computed<Array<{ id: Domain; label: string }>>(() => [
  { id: 'all', label: t('studioFilterAll') },
  { id: 'stories', label: t('stories') },
  { id: 'tips', label: t('tips') },
  { id: 'dictionaries', label: t('dictionaries') },
  { id: 'timeline', label: t('timeline') },
]);
const domainKinds: Record<Exclude<Domain, 'all'>, ReaderKind[]> = {
  stories: ['volume', 'part', 'chapter'],
  tips: ['category', 'tip', 'tipSection'],
  dictionaries: ['language', 'word', 'grammar'],
  timeline: ['periodization', 'event'],
};
const kindLabels = computed<Record<ReaderKind, string>>(() => ({ 
  series: t('studioKindSeries'), volume: t('studioKindVolume'), part: t('studioKindPart'), chapter: t('chapter'),
  category: t('studioKindCategory'), tip: t('tip'), tipSection: t('tipSection'),
  language: t('studioKindLanguage'), word: t('word'), grammar: t('grammar'),
  periodization: t('studioKindPeriodization'), event: t('event'),
}));
const { data: series, pending: seriesPending, error: seriesError, refresh: refreshSeries,
  clear: clearSeries } =
  await useReaderFetch<ReaderNode[]>('search',()=>readerRoot.value+'/series');
const { data: tree, pending: treePending, error: treeError, refresh: refreshTree,
  clear: clearTree } =
  await useAsyncData<ReaderNode[]>(
    computed(() => 'search-series-tree:' + readerRoot.value + ':' + selectedSeriesId.value),
    async () => selectedSeriesId.value
      ? await $fetch<ReaderNode[]>(readerRoot.value+'/series/' + encodeURIComponent(selectedSeriesId.value) + '/tree',{
          onResponseError({response}){checkReaderResponse(response.status);},
        })
      : [],
    { default: () => [] },
  );
// A live reader tab can retain a previously published snapshot when an
// author revokes an ancestor in another tab. A new HTTP request already
// respects the server-side effective-publication check, but old Nuxt data
// must never be treated as current when this tab is resumed from hidden/BFCache.
// This is a focus/re-entry boundary, not real-time push-based revocation.
const { revalidating: revalidationPending } = usePublicReaderRevalidation([
  { clear: clearTree, refresh: refreshTree },
  { clear: clearSeries, refresh: refreshSeries },
]);

const selectedSeries = computed(() => (series.value ?? [])
  .find(item => item.id === selectedSeriesId.value));
const scopedTree = computed(() => (tree.value ?? []).some(node => node.kind === 'series' && node.id === selectedSeriesId.value) ? tree.value ?? [] : []);
const byId = computed(() => new Map(scopedTree.value.map(node => [node.id, node])));
function chooseSeries(event: Event) {
  const id = (event.target as HTMLSelectElement).value;
  if (id) void navigateTo({ path: '/search', query: { series: id } });
}
function clearFilters() {
  query.value = '';
  domain.value = 'all';
  sortOrder.value = 'recent';
}
function searchFields(node: ReaderNode): string[] {
  const fields = [node.content.title];
  const parent = node.parentId ? byId.value.get(node.parentId) : null;
  if (node.kind==='tip' && parent?.kind==='category') fields.push(parent.content.title);
  if (node.kind === 'tip' && node.content.details.tags) {
    try {
      const tags: unknown = JSON.parse(node.content.details.tags);
      if (Array.isArray(tags)) fields.push(...tags.filter((tag): tag is string => typeof tag === 'string'));
    } catch { /* Malformed public metadata must not crash search. */ }
  }
  if (node.kind === 'word' && node.content.details.meanings) {
    try {
      const meanings: unknown = JSON.parse(node.content.details.meanings);
      if (Array.isArray(meanings)) for (const meaning of meanings) {
        if (meaning && typeof meaning === 'object') {
          const sense = meaning as Record<string, unknown>;
          if (typeof sense.definition === 'string') fields.push(sense.definition);
        }
      }
    } catch { /* Ignore unsupported legacy data. */ }
  }
  return fields;
}
const normalizedQuery = computed(() => query.value.trim().toLocaleLowerCase());
const hasFilters = computed(() => !!normalizedQuery.value || domain.value !== 'all' || sortOrder.value !== 'recent');
const results = computed(() => scopedTree.value
  .filter(node => node.kind !== 'series')
  .filter(node => domain.value === 'all' || domainKinds[domain.value].includes(node.kind))
  .filter(node => !normalizedQuery.value || searchFields(node)
    .some(value => value.toLocaleLowerCase().includes(normalizedQuery.value)))
  .sort((a, b) => {
    if (sortOrder.value === 'recent') return (b.publishedAt ?? b.draftUpdatedAt ?? 0) - (a.publishedAt ?? a.draftUpdatedAt ?? 0) || a.id.localeCompare(b.id);
    return a.content.title.localeCompare(b.content.title, 'ja') || a.id.localeCompare(b.id);
  }));
function itemLink(node: ReaderNode): string {
  return publicNodeRoute(scopedTree.value,node.id) ?? '/jump/' + encodeURIComponent(node.id);
}
const summaries = computed(() => new Map(results.value.map(node => [node.id, richContentExcerpt(node.content.body ?? '')])));
function parentNames(node: ReaderNode): string[] {
  const names: string[] = [];
  const seen = new Set([node.id]);
  let parent = node.parentId ? byId.value.get(node.parentId) : null;
  while (parent && parent.kind !== 'series' && !seen.has(parent.id)) {
    seen.add(parent.id);
    names.unshift(parent.content.title);
    parent = parent.parentId ? byId.value.get(parent.parentId) : null;
  }
  return names;
}
</script>

<template>
  <div>
    <TopicPath :items="[{ label: t('home'), to: '/' }, ...(selectedSeries && !revalidationPending && !seriesPending && !seriesError && !isPublicUnavailable(treeError) ? [{ label: selectedSeries.content.title, to: '/series/' + encodeURIComponent(selectedSeriesId) }] : []), { label: t('searchTitle') }]" />
    <ReaderPanel>
      <PageTitle :title="t('searchTitle')" />
      <ReadingSkeleton v-if="revalidationPending || seriesPending" :label="t('loading')" />
      <div v-else-if="seriesError" role="alert">
        <p class="error-text">{{ t('seriesLoadError') }}</p>
        <ActionButton variant="solid" @click="refreshSeries()">{{ t('retry') }}</ActionButton>
      </div>
      <template v-else-if="!selectedSeriesId">
        <p v-if="!series?.length" class="note">{{ t('seriesEmpty') }}</p>
        <template v-else>
          <div class="search-filters">
            <label>{{ t('studioKindSeries') }}
              <select id="public-search-series" :value="''" @change="chooseSeries">
                <option value="">{{ t('searchSelectSeries') }}</option>
                <option v-for="item in series" :key="item.id" :value="item.id">{{ item.content.title }}</option>
              </select>
            </label>
          </div>
          <p class="note">{{ t('searchChooseSeries') }}</p>
        </template>
      </template>
      <div v-else-if="!selectedSeries || isPublicUnavailable(treeError)" role="alert">
        <p class="error-text">{{ t('readerSeriesUnavailable') }}</p>
        <NuxtLink to="/search">{{ t('searchSelectSeries') }}</NuxtLink>
      </div>
      <template v-else>
        <div class="search-filters">
          <label><i class="bi bi-search filter-icon" aria-hidden="true" />{{ t('searchQueryLabel') }}
            <input v-model="query" type="search" :placeholder="t('searchPlaceholder')" />
          </label>
          <label>{{ t('shellResourceTypes') }}
            <select id="public-search-domain" v-model="domain">
              <option v-for="item in domains" :key="item.id" :value="item.id">{{ item.label }}</option>
            </select>
          </label>
          <label>{{ t('searchSortLabel') }}
            <select id="public-search-sort" v-model="sortOrder">
              <option value="recent">{{ t('searchRecent') }}</option>
              <option value="title">{{ t('searchTitleSort') }}</option>
            </select>
          </label>
        </div>
        <ReadingSkeleton v-if="treePending" :label="t('searchLoading')" />
        <div v-else-if="treeError" role="alert">
          <p class="error-text">{{ t('searchLoadError') }}</p>
          <ActionButton variant="solid" @click="refreshTree()">{{ t('retry') }}</ActionButton>
        </div>
        <template v-else>
          <p role="status" class="note">{{ selectedSeries.content.title }}：{{ results.length }} {{ t('searchResultsUnit') }}</p>
          <ReaderEventDialog ref="eventDialog" />
          <ul v-if="results.length" class="reader-list">
            <li v-for="item in results" :key="item.id" class="search-result">
              <NuxtLink :to="itemLink(item)" :aria-describedby="'result-context-' + item.id"
                :aria-haspopup="item.kind==='event'?'dialog':undefined"
                @click.capture="eventDialog?.show($event,item,selectedSeriesId)">{{ item.content.title }}</NuxtLink>
              <span :id="'result-context-' + item.id" class="note"> - {{ kindLabels[item.kind] }}
                <template v-for="(name,index) in parentNames(item)" :key="index">
                  <i v-if="index" class="bi bi-chevron-right" aria-hidden="true" /><template v-else> - </template>{{ name }}
                </template>
              </span>
              <p v-if="summaries.get(item.id)" class="result-summary">{{ summaries.get(item.id) }}</p>
              <RecentUpdateDates :item="item" update-only />
            </li>
          </ul>
          <template v-else>
            <p>{{ t(hasFilters ? 'searchEmpty' : 'searchInitialEmpty') }}</p>
            <ActionButton v-if="hasFilters" @click="clearFilters">{{ t('readerClearFilters') }}</ActionButton>
          </template>
        </template>
      </template>
    </ReaderPanel>
  </div>
</template>

<style scoped>
.search-filters { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(12rem, 100%),1fr)); gap:var(--space-field-group-gap); margin:1.2rem 0; }
.search-filters label { display:block; min-width:0; }
.search-result {
  position:relative; isolation:isolate; min-width:0; padding:var(--space-card-padding) calc(var(--space-card-padding) / 2); overflow-wrap:anywhere;
  background:var(--color-background-soft); border:1px solid var(--color-border-base); border-radius:var(--radius-input);
}
.search-result .bi-chevron-right { margin-inline:var(--space-action-gap); }
.search-result > a { display:inline; padding:0; border:0; background:none; font-weight:650; }
/* Only the title is announced as the link name. There is one destination per result. */
.search-result > a::after { content:""; position:absolute; inset:0; z-index:1; border-radius:var(--radius-input); }
.search-result:hover, .search-result:has(> a:focus-visible) { background:var(--color-background-input); }
.search-result:has(> a:focus-visible) { outline:3px solid var(--color-focus-ring); outline-offset:3px; }
.search-result > a:focus-visible { outline:none; }
.search-result > a:hover, .search-result > a:focus-visible { text-decoration:underline; background:none; }
.search-result:active { background:var(--color-background-bold); }
.result-summary { white-space:pre-wrap; overflow-wrap:anywhere; display:-webkit-box; -webkit-box-orient:vertical;
  -webkit-line-clamp:3; line-clamp:3; overflow:hidden; margin:.4rem 0; }
</style>
