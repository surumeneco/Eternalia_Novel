<script setup lang="ts">
import type { ReaderKind, ReaderNode } from '~/types/reader';
import { richContentExcerpt } from '~/utils/rich-content-tokenizer';
import { publicNodeRoute } from '~/utils/public-node-route';
import { formatJstDisplay } from '~/utils/jst-publication-time';
import { isPublicUnavailable } from '~/composables/usePublicReaderRevalidation';

type Domain = 'all' | 'stories' | 'tips' | 'dictionaries' | 'timeline';
type SortOrder = 'recent' | 'title' | 'manual';
const { t, language } = useUiLocale();
const route = useRoute();
const router = useRouter();
const selectedSeriesId = computed(() => typeof route.query.series === 'string' ? route.query.series : '');
function filtersFromUrl(values: typeof route.query): { query: string; domain: Domain; sort: SortOrder } {
  const domain = values.domain;
  const sort = values.sort;
  return {
    query: typeof values.q === 'string' ? values.q.slice(0, 150) : '',
    domain: domain === 'stories' || domain === 'tips' || domain === 'dictionaries' || domain === 'timeline' ? domain : 'all',
    sort: sort === 'title' || sort === 'manual' ? sort : 'recent',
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
  await useFetch<ReaderNode[]>('/api/public/series');
const { data: tree, pending: treePending, error: treeError, refresh: refreshTree,
  clear: clearTree } =
  await useAsyncData<ReaderNode[]>(
    computed(() => 'search-public-series-tree:' + selectedSeriesId.value),
    async () => selectedSeriesId.value
      ? await $fetch<ReaderNode[]>('/api/public/series/' + encodeURIComponent(selectedSeriesId.value) + '/tree')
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
const kindOrder: Record<ReaderKind, number> = {
  series: -1, volume: 0, part: 0, chapter: 0,
  category: 1, tip: 0, tipSection: 0,
  language: 2, word: 0, grammar: 1,
  periodization: 3, event: 0,
};
function manualPath(node: ReaderNode): number[] {
  const path = [kindOrder[node.kind], node.order];
  const visited = new Set<string>([node.id]);
  let parentId = node.parentId;
  while (parentId && !visited.has(parentId) && path.length < 24) {
    visited.add(parentId);
    const parent = byId.value.get(parentId);
    if (!parent || parent.kind === 'series') break;
    path.unshift(kindOrder[parent.kind], parent.order);
    parentId = parent.parentId;
  }
  return path;
}
function manualOrder(a: ReaderNode, b: ReaderNode): number {
  const left = manualPath(a), right = manualPath(b);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    if (left[i] !== right[i]) return left[i]! - right[i]!;
  }
  return left.length - right.length || a.id.localeCompare(b.id);
}
function searchFields(node: ReaderNode): string[] {
  const fields = [node.content.title];
  if (node.content.body) fields.push(node.content.body);
  const parent = node.parentId ? byId.value.get(node.parentId) : null;
  if (parent) fields.push(parent.content.title);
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
          if (typeof sense.partOfSpeech === 'string') fields.push(sense.partOfSpeech);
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
    if (sortOrder.value === 'recent') return b.publishedAt - a.publishedAt || a.id.localeCompare(b.id);
    if (sortOrder.value === 'title') return a.content.title.localeCompare(b.content.title, 'ja') || a.id.localeCompare(b.id);
    return manualOrder(a, b);
  }));
function itemLink(node: ReaderNode): string {
  return publicNodeRoute(scopedTree.value,node.id) ?? '/jump/' + encodeURIComponent(node.id);
}
const summaries = computed(() => new Map(results.value.map(node => [node.id, richContentExcerpt(node.content.body ?? '')])));
function parentName(node: ReaderNode): string {
  return node.parentId ? byId.value.get(node.parentId)?.content.title ?? '' : '';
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
        <button type="button" class="inline-action" @click="refreshSeries()">{{ t('retry') }}</button>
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
          <label>{{ t('searchQueryLabel') }}
            <input v-model="query" type="search" maxlength="150" :placeholder="t('searchPlaceholder')" />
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
              <option value="manual">{{ t('searchManual') }}</option>
            </select>
          </label>
        </div>
        <ReadingSkeleton v-if="treePending" :label="t('searchLoading')" />
        <div v-else-if="treeError" role="alert">
          <p class="error-text">{{ t('searchLoadError') }}</p>
          <button type="button" class="inline-action" @click="refreshTree()">{{ t('retry') }}</button>
        </div>
        <template v-else>
          <p role="status" class="note">{{ selectedSeries.content.title }}：{{ results.length }} {{ t('searchResultsUnit') }}</p>
          <ul v-if="results.length" class="reader-list">
            <li v-for="item in results" :key="item.id" class="search-result">
              <NuxtLink :to="itemLink(item)" :aria-describedby="'result-context-' + item.id">{{ item.content.title }}</NuxtLink>
              <span :id="'result-context-' + item.id" class="note"> · {{ kindLabels[item.kind] }}
                <template v-if="parentName(item)"> · {{ parentName(item) }}</template>
              </span>
              <p v-if="summaries.get(item.id)" class="result-summary">{{ summaries.get(item.id) }}</p>
              <small class="note">{{ t('searchPublishedUpdated') }}
                <time :datetime="new Date(item.publishedAt).toISOString()">{{ formatJstDisplay(item.publishedAt, language) }}</time>
              </small>
            </li>
          </ul>
          <template v-else>
            <p>{{ t(hasFilters ? 'searchEmpty' : 'searchInitialEmpty') }}</p>
            <button v-if="hasFilters" type="button" class="inline-action" @click="clearFilters">{{ t('readerClearFilters') }}</button>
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
  position:relative; isolation:isolate; min-width:0; padding:var(--space-card-padding); overflow-wrap:anywhere;
  background:var(--color-background-soft); border:1px solid var(--color-border-base); border-radius:var(--radius-input);
}
.search-result > a { display:inline; padding:0; border:0; background:none; font-weight:650; }
/* Only the title is announced as the link name. There is one destination per result. */
.search-result > a::after { content:""; position:absolute; inset:0; z-index:1; border-radius:var(--radius-input); }
.search-result:hover, .search-result:has(> a:focus-visible) { background:var(--color-background-input); }
.search-result:has(> a:focus-visible) { outline:3px solid #e9ff7f; outline-offset:3px; }
.search-result > a:focus-visible { outline:none; }
.search-result > a:hover, .search-result > a:focus-visible { text-decoration:underline; background:none; }
.search-result:active { background:var(--color-background-bold); }
.result-summary { white-space:pre-wrap; overflow-wrap:anywhere; display:-webkit-box; -webkit-box-orient:vertical;
  -webkit-line-clamp:3; line-clamp:3; overflow:hidden; margin:.4rem 0; }
</style>
