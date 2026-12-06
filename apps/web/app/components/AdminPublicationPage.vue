<script setup lang="ts">
import { snapshotActionLabel, snapshotActionMessages } from '~/utils/publication-action';
import { localizeApiError } from '~/utils/api-error-localization';
import { parseJstLocalDateTime, formatJstLocalDateTime, formatJstDisplay } from '~/utils/jst-publication-time';
import type { AuthorNode } from '~/types/author';
import type { ReaderKind } from '~/types/reader';
import { authorPublicationStatus, useAuthorPublicationClock } from '~/utils/author-publication-status';
const { t, language } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
const route = useRoute();
const props = defineProps<{ seriesId?: string }>();
const canonicalSeriesId = computed(() => props.seriesId ?? null);
const canonicalRoot = computed(() => canonicalSeriesId.value ? '/admin/series/' + encodeURIComponent(canonicalSeriesId.value) : null);

interface AuthState { configured: boolean; authenticated: boolean }
const { data: auth, pending: authPending, refresh: refreshAuth } = await useFetch<AuthState>('/api/auth/me');
const nodes = ref<AuthorNode[]>([]);
const loading = ref(false);
const busyId = ref<string | null>(null);
const errorText = ref('');
const successText = ref('');
const { authorityNow, setServerTime, isDisposed } = useAuthorPublicationClock(() => nodes.value);
const selectedSeriesId = ref<string>('');
const section = ref(canonicalSeriesId.value ? 'all' : 'series');
const loadedOnce = ref(false);
const lastLoadSucceeded = ref(false);
const mutationDisabled = computed(() => !!busyId.value || loading.value || !lastLoadSucceeded.value);
const kindFilter = ref<ReaderKind | 'all'>('all');
const rangeStart = ref('');
const rangeEnd = ref('');
const sortMode = ref<'hierarchy' | 'date-desc' | 'date-asc'>('hierarchy');
const dateRange = computed(() => {
  const start = rangeStart.value ? parseJstLocalDateTime(rangeStart.value) : null;
  const end = rangeEnd.value ? parseJstLocalDateTime(rangeEnd.value) : null;
  const error = (rangeStart.value && start === null) || (rangeEnd.value && end === null) ? 'invalid'
    : start !== null && end !== null && start > end ? 'reverse' : null;
  return { start, end, error };
});
const statusFilter = ref('all');
const search = ref('');
const scheduled = reactive<Record<string, string>>({});
const scheduleBaseline = reactive<Record<string, {value:string; revision:number; title:string}>>({});
const scheduleAcknowledged = reactive<Record<string, {revision:number; submitted?:string}>>({});
const wording = (ja:string, en:string) => language.value === 'en' ? en : ja;
function savedSchedule(node: AuthorNode) {
  return node.publicSince === null ? '' : (formatJstLocalDateTime(node.publicSince) ?? '');
}
function scheduleDirty(id:string) {
  return !!scheduleBaseline[id] && scheduled[id] !== scheduleBaseline[id]!.value;
}
function scheduleConflict(node:AuthorNode) {
  return scheduleDirty(node.id) && scheduleBaseline[node.id]!.revision !== node.revision;
}
function acknowledge(node:AuthorNode, submitted?:string) {
  if (scheduleBaseline[node.id]?.revision === node.revision) {
    scheduleAcknowledged[node.id] = {revision:node.revision + 1, submitted};
  }
}
function reconcileSchedule(incoming:AuthorNode[]) {
  const ids = new Set(incoming.map(node => node.id));
  for (const node of incoming) {
    const id = node.id, value = savedSchedule(node);
    const ack = scheduleAcknowledged[id];
    if (!scheduleDirty(id) || ack?.revision === node.revision) {
      if (!scheduleDirty(id) || (ack?.submitted !== undefined && scheduled[id] === ack.submitted)) scheduled[id] = value;
      scheduleBaseline[id] = {value, revision:node.revision, title:node.draft.title};
    }
    if (ack && node.revision >= ack.revision) delete scheduleAcknowledged[id];
  }
  for (const id of Object.keys(scheduleBaseline)) {
    if (ids.has(id)) continue;
    delete scheduleAcknowledged[id];
    if (!scheduleDirty(id)) { delete scheduled[id]; delete scheduleBaseline[id]; }
  }
}
const missingSchedules = computed(() => Object.entries(scheduleBaseline).filter(([id]) => !nodes.value.some(node => node.id === id) && scheduleDirty(id)));
async function discardSchedule(id:string) {
  if (busyId.value || loading.value || !await showConfirmation(wording('この行の未保存日時を破棄しますか？','Discard unsaved date in this row?'))) return;
  if (busyId.value || loading.value) return;
  const node = nodes.value.find(item => item.id === id);
  delete scheduleAcknowledged[id];
  if (node) {
    const value = savedSchedule(node);
    scheduled[id] = value;
    scheduleBaseline[id] = {value, revision:node.revision, title:node.draft.title};
  } else { delete scheduled[id]; delete scheduleBaseline[id]; }
}
const batchSelection=ref<string[]>([]);
const batchResults=reactive<Record<string,'success'|'failed'|'unknown'>>({});
const batchSnapshotOperations=reactive<Record<string,ReturnType<typeof snapshotActionMessages>>>({});
const selectionTitles=reactive<Record<string,string>>({});
const batchReasons=reactive<Record<string,string>>({});
const batchSummary=ref<{failed:number;unknown:number}|null>(null);
function rowMutationDisabled(id:string) {
  return mutationDisabled.value || batchResults[id] === 'unknown';
}
watch(batchSelection,ids=>{
  for(const id of ids){const node=nodes.value.find(n=>n.id===id);if(node)selectionTitles[id]=selectionDescription(node);}
});

const types = computed<Record<ReaderKind, string>>(() => ({
  series: t('studioKindSeries'), volume: t('studioKindVolume'), part: t('studioKindPart'), chapter: t('chapter'),
  category: t('studioKindCategory'), tip: t('tip'), tipSection: t('tipSection'),
  language: t('studioKindLanguage'), word: t('word'), grammar: t('grammar'),
  periodization: t('studioKindPeriodization'), event: t('event'),
}));
const sections: Record<string, ReaderKind[]> = {
  all: ['volume', 'part', 'chapter', 'category', 'tip', 'tipSection', 'language', 'word', 'grammar', 'periodization', 'event'],
  series: ['series'],
  stories: ['volume', 'part', 'chapter'],
  tips: ['category', 'tip', 'tipSection'],
  dictionaries: ['language', 'word', 'grammar'],
  timeline: ['periodization', 'event'],
};
const availableKinds = computed(() => sections[section.value] ?? []);
watch(section, () => { kindFilter.value = 'all'; });
const byId = computed(() => new Map(nodes.value.map(node => [node.id, node])));
const seriesList = computed(() => nodes.value.filter(node => node.kind === 'series' && node.parentId === null)
  .sort((a, b) => a.order - b.order || a.draft.title.localeCompare(b.draft.title, 'ja')));
const canonicalSeries = computed(() => auth.value?.authenticated && canonicalSeriesId.value
  ? seriesList.value.find(node => node.id === canonicalSeriesId.value) : undefined);
const backPath = computed(() => canonicalRoot.value ? canonicalSeries.value ? canonicalRoot.value : '/admin/series' : '/studio');
const breadcrumbs = computed(() => canonicalRoot.value ? [
  { label: t('home'), to: '/' },
  { label: t('adminHome'), to: '/admin' },
  { label: t('studioKindSeries'), to: '/admin/series' },
  ...(canonicalSeries.value ? [{ label: canonicalSeries.value.draft.title, to: canonicalRoot.value }] : []),
  { label: t('studioPublicationManagement') },
] : [
  { label: t('home'), to: '/' },
  { label: t('studio'), to: '/studio' },
  { label: t('studioPublicationManagement') },
]);
function sectionForKind(kind: ReaderKind): string {
  if (kind === 'series') return 'series';
  if (kind === 'category' || kind === 'tip' || kind === 'tipSection') return 'tips';
  if (kind === 'language' || kind === 'word' || kind === 'grammar') return 'dictionaries';
  if (kind === 'periodization' || kind === 'event') return 'timeline';
  return 'stories';
}
const kindOrder: Record<ReaderKind, number> = {
  series: 0, volume: 0, part: 0, chapter: 0,
  category: 1, tip: 0, tipSection: 0,
  language: 2, word: 0, grammar: 1,
  periodization: 3, event: 0,
};
function ancestry(node: AuthorNode): AuthorNode[] {
  const path: AuthorNode[] = [];
  const visited = new Set<string>();
  let current: AuthorNode | undefined = node;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current);
    current = current.parentId ? byId.value.get(current.parentId) : undefined;
  }
  return path;
}
function published(node: AuthorNode): boolean {
  return authorPublicationStatus(node, byId.value, authorityNow.value).label === 'pubVisible';
}
function status(node: AuthorNode): string {
  const state = authorPublicationStatus(node, byId.value, authorityNow.value);
  if (state.label === 'pubAncestorPrivate') {
    const blocked = state.ancestor;
    return t(state.label) + '：' + types.value[blocked.kind] + ' ' + (blocked.published?.value.title ?? blocked.draft.title);
  }
  return t(state.label);
}
const filtered = computed(() => nodes.value.filter(node => {
  // Public management is per-series. Never interleave unrelated worlds.
  if (!selectedSeriesId.value || ancestry(node)[0]?.id !== selectedSeriesId.value) return false;
  if (canonicalSeriesId.value && node.kind === 'series') return false;
  if (!sections[section.value]?.includes(node.kind)) return false;
  if (kindFilter.value !== 'all' && node.kind !== kindFilter.value) return false;
  const { start, end, error } = dateRange.value;
  if (!error && (start !== null || end !== null)) {
    if (node.publicSince === null || (start !== null && node.publicSince < start) || (end !== null && node.publicSince > end)) return false;
  }
  if (search.value.trim()) {
    const needle = search.value.trim().toLocaleLowerCase();
    if (!ancestry(node).slice(canonicalSeriesId.value ? 1 : 0).some(part => part.draft.title.toLocaleLowerCase().includes(needle))) return false;
  }
  if (statusFilter.value === 'visible' && !published(node)) return false;
  if (statusFilter.value === 'hidden' && published(node)) return false;
  if (statusFilter.value === 'unpublished' && node.published) return false;
  return true;
}).sort((a, b) => {
  if (sortMode.value !== 'hierarchy') {
    if (a.publicSince === null && b.publicSince !== null) return 1;
    if (a.publicSince !== null && b.publicSince === null) return -1;
    if (a.publicSince !== null && b.publicSince !== null && a.publicSince !== b.publicSince) {
      return sortMode.value === 'date-asc' ? a.publicSince - b.publicSince : b.publicSince - a.publicSince;
    }
  }
  const left = ancestry(a).flatMap(node => [kindOrder[node.kind], node.order]);
  const right = ancestry(b).flatMap(node => [kindOrder[node.kind], node.order]);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    if (left[i] !== right[i]) return left[i]! - right[i]!;
  }
  return left.length - right.length || a.id.localeCompare(b.id);
}));
async function changeSeries(event: Event) {
  if (canonicalSeriesId.value) return;
  const id = (event.target as HTMLSelectElement).value;
  selectedSeriesId.value = seriesList.value.some(item => item.id === id) ? id : '';
  section.value = 'series';
  statusFilter.value = 'all';
  kindFilter.value = 'all';
  rangeStart.value = '';
  rangeEnd.value = '';
  sortMode.value = 'hierarchy';
  search.value = '';
  errorText.value = '';
  successText.value = '';
  await navigateTo({ path: '/studio/publication', query: selectedSeriesId.value ? { series: selectedSeriesId.value } : {} }, { replace: true });
}
function editorPath(node: AuthorNode): string {
  const root = '/admin/series/' + encodeURIComponent(selectedSeriesId.value);
  if (node.kind === 'series') return root + '/edit';
  const groups: Record<Exclude<ReaderKind, 'series'>, string> = {
    volume:'stories/volumes', part:'stories/parts', chapter:'stories/chapters',
    category:'settings/categories', tip:'settings/tips', tipSection:'settings/sections',
    language:'dictionaries/languages', word:'dictionaries/words', grammar:'dictionaries/grammar',
    periodization:'timeline/periods', event:'timeline/events',
  };
  return root + '/' + groups[node.kind] + '/' + encodeURIComponent(node.id) + '/edit';
}
function pathTitle(node: AuthorNode): string {
  const path = ancestry(node);
  return (canonicalSeriesId.value ? path.slice(1, -1) : path).map(item => item.draft.title).join(' / ');
}
async function load(): Promise<boolean> {
  if (!auth.value?.authenticated) return false;
  loading.value = true;
  lastLoadSucceeded.value = false;
  errorText.value = '';
  try {
    const response = await $fetch.raw<AuthorNode[]>('/api/admin/nodes');
    const incoming = response._data;
    const sampled = Number(response.headers.get('X-Eternalia-Server-Time'));
    if (!Array.isArray(incoming) || !Number.isSafeInteger(sampled) || sampled <= 0) throw new Error('Missing server time');
    if (isDisposed()) return false;
    reconcileSchedule(incoming);
    nodes.value = incoming;
    setServerTime(sampled);
    if (canonicalSeriesId.value) {
      selectedSeriesId.value = canonicalSeries.value?.id ?? '';
    } else if (!seriesList.value.some(node => node.id === selectedSeriesId.value)) {
      selectedSeriesId.value = '';
    }
    loadedOnce.value = true;
    lastLoadSucceeded.value = true;
    return true;
  } catch {
    errorText.value = t('pubLoadError');
    return false;
  } finally {
    loading.value = false;
  }
}
onMounted(async () => {
  await refreshAuth();
  if (!auth.value?.authenticated || !await load()) return;
  const requestedSeries = canonicalSeriesId.value ?? (typeof route.query.series === 'string' ? route.query.series : '');
  const requestedTarget = typeof route.query.target === 'string' ? byId.value.get(route.query.target) : null;
  const targetSeriesId = requestedTarget ? ancestry(requestedTarget)[0]?.id ?? '' : '';
  if (requestedSeries && seriesList.value.some(node => node.id === requestedSeries)) {
    selectedSeriesId.value = requestedSeries;
  } else if (!canonicalSeriesId.value && targetSeriesId && seriesList.value.some(node => node.id === targetSeriesId)) {
    selectedSeriesId.value = targetSeriesId;
  }
  if (requestedTarget && targetSeriesId === selectedSeriesId.value && (!canonicalSeriesId.value || requestedTarget.kind !== 'series')) {
    section.value = sectionForKind(requestedTarget.kind);
  }
});
const visibleSelected=computed(()=>filtered.value.filter(n=>batchSelection.value.includes(n.id)));
const hiddenSelected=computed(()=>batchSelection.value.filter(id=>!filtered.value.some(n=>n.id===id)));
const allVisibleSelected=computed(()=>filtered.value.length>0&&visibleSelected.value.length===filtered.value.length);
const batchDisabled=computed(()=>mutationDisabled.value||!!dateRange.value.error||!batchSelection.value.length||hiddenSelected.value.length>0||batchSelection.value.some(id=>batchResults[id]==='unknown'));
function toggleVisible() {
  const visible=new Set(filtered.value.map(n=>n.id));
  batchSelection.value=allVisibleSelected.value?batchSelection.value.filter(id=>!visible.has(id)):[...new Set([...batchSelection.value,...visible])];
}
function releaseHidden(){batchSelection.value=batchSelection.value.filter(id=>!hiddenSelected.value.includes(id));}
function batchSnapshotLabel(targets: readonly AuthorNode[]) {
  const labels = new Set(targets.map(snapshotActionLabel));
  return labels.size === 1 ? t([...labels][0]!) : t('pubBatchPublish');
}
function resultLabel(id:string,state:'success'|'failed'|'unknown') {
  const operation = batchSnapshotOperations[id];
  if(state==='success')return operation?t(operation.success):wording('変更完了','Updated');
  const status = state==='failed'?wording('変更失敗','Failed'):wording('結果未確認（再読込して確認してください）','Unverified result (reload and check)');
  return operation?t(operation.label)+' — '+status:status;
}
function snapshotSuccessSummary(ids: readonly string[]) {
  const counts = new Map<ReturnType<typeof snapshotActionMessages>['success'],number>();
  for(const id of ids){const key=batchSnapshotOperations[id]!.success;counts.set(key,(counts.get(key)??0)+1);}
  return [...counts].map(([key,count])=>wording(count+t('pubResultsUnit')+'：',count+' '+t('pubResultsUnit')+' — ')+t(key)).join(' / ');
}
function selectionDescription(node:AuthorNode) {
  return [pathTitle(node),types.value[node.kind]+' '+node.draft.title].filter(Boolean).join(' / ');
}
function targetDescription(node:AuthorNode) {
  return selectionDescription(node)+' — '+
    t('pubDateLabel')+(node.publicSince===null?t('pubUnset'):formatJstDisplay(node.publicSince,language.value));
}
async function updateBatch(kind:'publish'|'show'|'hide') {
  if(batchDisabled.value||!auth.value?.authenticated)return;
  // Capture the exact visible selection before confirmation. Changes to a
  // filter or an external revision can never silently add/remove a target.
  const chosen=visibleSelected.value.slice();
  if(!chosen.length)return;
  busyId.value='batch';
  try {
    const verb=kind==='publish'?batchSnapshotLabel(chosen):kind==='show'?t('pubBatchShow'):t('pubBatchHide');
    const impact=kind==='publish'?wording('対象ごとの操作内容を確認してください。','Review the action for each selected item.'):
      kind==='show'?wording('公開開始日時は保持し、未設定の場合は現在時刻を設定します。','Keep start dates; set missing dates to the current time.'):
      wording('公開開始日時は保持します。','Keep publication start dates.');
    const details=chosen.map(node=>kind==='publish'
      ?targetDescription(node)+' — '+t(snapshotActionLabel(node))+'：'+t(snapshotActionMessages(node).confirmation)
      :targetDescription(node));
    if(!await showConfirmation(verb+' ('+chosen.length+' '+t('pubResultsUnit')+') — '+impact,details,
      kind==='publish'?{accept:verb,cancel:t('dialogCancel')}:undefined))return;
    errorText.value='';successText.value='';batchSummary.value=null;
    const completed:string[]=[];
    for(const node of chosen){
      delete batchResults[node.id];
      delete batchReasons[node.id];
      if(kind==='publish')batchSnapshotOperations[node.id]=snapshotActionMessages(node);
      else delete batchSnapshotOperations[node.id];
      if(kind==='show'&&!node.published){batchResults[node.id]='failed';batchReasons[node.id]=t('pubPublishFirst');continue;}
      try{
        const endpoint=kind==='publish'?'publish':'visibility';
        const body=kind==='publish'?{expectedRevision:node.revision}:{expectedRevision:node.revision,
          isPublic:kind==='show',publicSince:node.publicSince};
        await $fetch('/api/admin/nodes/'+encodeURIComponent(node.id)+'/'+endpoint,{method:'POST',body});
        if (kind !== 'publish') acknowledge(node);
        completed.push(node.id);
      }catch(error:unknown){
        const code=(error as {statusCode?:number;status?:number})?.statusCode??(error as {status?:number})?.status;
        batchResults[node.id]=typeof code==='number'&&code>=400&&code<500?'failed':'unknown';
        if(batchResults[node.id]==='failed')batchReasons[node.id]=localizeApiError(error, language.value, t, t('pubUpdateFailed'));
      }
    }
    const loaded=await load();
    for(const id of completed)batchResults[id]=loaded?'success':'unknown';
    if(loaded)batchSelection.value=batchSelection.value.filter(id=>!completed.includes(id));
    successText.value=loaded&&completed.length?(kind==='publish'?snapshotSuccessSummary(completed):t('pubBatchCompleted')+' '+completed.length):'';
    batchSummary.value={failed:chosen.filter(node=>batchResults[node.id]==='failed').length,
      unknown:chosen.filter(node=>batchResults[node.id]==='unknown').length};
    if(!loaded)errorText.value=t('pubLoadError');
  } finally {busyId.value=null;}
}
function acknowledgeUnknown(id:string) {
  if(mutationDisabled.value||batchResults[id]!=='unknown')return;
  // This acknowledges uncertainty, not success. A fresh deliberate selection
  // is needed for any further operation on this row.
  delete batchResults[id];
  delete batchReasons[id];
  delete batchSnapshotOperations[id];
  batchSelection.value=batchSelection.value.filter(value=>value!==id);
}
async function saveSchedule(node: AuthorNode) {
  if (rowMutationDisabled(node.id) || !node.published || scheduleConflict(node)) return;
  const input = scheduled[node.id];
  // Empty means clear the future schedule. The domain visibility contract
  // normalizes null to the current time for an already-published public item.
  const time = input ? parseJstLocalDateTime(input) : null;
  if (input && time === null) {
    errorText.value = t('pubDateRequired');
    return;
  }
  busyId.value = node.id;
  errorText.value = '';
  successText.value = '';
  try {
    await $fetch('/api/admin/nodes/' + encodeURIComponent(node.id) + '/visibility', {
      method: 'POST',
      body: { expectedRevision: scheduleBaseline[node.id]?.revision ?? node.revision, isPublic: node.isPublic, publicSince: time },
    });
    acknowledge(node, input);
    // A successful POST is not a verified final state if the readback fails.
    if (await load()) successText.value = t('pubDateSaved');
  } catch {
    errorText.value = t('pubDateSaveFailed');
  } finally {
    busyId.value = null;
  }
}
async function action(node: AuthorNode, kind: 'publish' | 'visibility') {
  if (rowMutationDisabled(node.id)) return;
  const snapshot = snapshotActionMessages(node);
  if (kind === 'publish' && !await showConfirmation(t(snapshot.confirmation), [targetDescription(node)],
    {accept:t(snapshot.label),cancel:t('dialogCancel')})) return;
  if (rowMutationDisabled(node.id)) return;
  const nextVisibility = !node.isPublic;
  if (kind === 'visibility' && nextVisibility && !node.published) {
    errorText.value = t('pubPublishFirst');
    return;
  }
  busyId.value = node.id;
  errorText.value = '';
  successText.value = '';
  try {
    if (kind === 'publish') {
      await $fetch('/api/admin/nodes/' + encodeURIComponent(node.id) + '/publish', {
        method: 'POST', body: { expectedRevision: node.revision },
      });
    } else {
      await $fetch('/api/admin/nodes/' + encodeURIComponent(node.id) + '/visibility', {
        method: 'POST',
        body: { expectedRevision: node.revision, isPublic: nextVisibility, publicSince: node.publicSince },
      });
    }
    if (kind === 'visibility') acknowledge(node);
    if (await load()) successText.value = kind === 'publish' ? t(snapshot.success) : t('pubUpdated');
  } catch (error: unknown) {
    errorText.value = localizeApiError(error, language.value, t, t('pubUpdateFailed'));
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <PageFrame :items="breadcrumbs">
    <PageTitle :title="t('studioPublicationManagement')">
      <template #actions>
        <NuxtLink :to="backPath">{{ canonicalSeriesId ? wording('シリーズ管理へ戻る', 'Back to series management') : t('pubBackToEdit') }}</NuxtLink>
      </template>
    </PageTitle>
      <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
      <div v-else-if="!auth?.configured" role="alert">{{ t('pubAuthNotConfigured') }}</div>
      <div v-else-if="!auth.authenticated" role="alert">
        <p>{{ t('pubLoginRequired') }}</p>
        <a href="/api/auth/discord">{{ t('studioDiscordLogin') }}</a>
      </div>
      <template v-else>
        <div class="publication-filters">
          <label v-if="!canonicalSeriesId">{{ t('searchSelectSeries') }}
            <select :value="selectedSeriesId" :disabled="loading || !!busyId" @change="changeSeries">
              <option value="">{{ t('searchSelectSeries') }}</option>
              <option v-for="series in seriesList" :key="series.id" :value="series.id">{{ series.draft.title }}</option>
            </select>
          </label>
          <label>{{ t('pubSectionLabel') }}
            <select v-model="section" :aria-label="t('pubSectionLabel')" :disabled="!selectedSeriesId || !!busyId">
              <option v-if="canonicalSeriesId" value="all">{{ t('studioFilterAll') }}</option>
              <option v-else value="series">{{ t('studioKindSeries') }}</option>
              <option value="stories">{{ t('pubStories') }}</option>
              <option value="tips">{{ t('tips') }}</option>
              <option value="dictionaries">{{ t('dictionaries') }}</option>
              <option value="timeline">{{ t('timeline') }}</option>
            </select>
          </label>
          <label>{{ wording('資料種別','Material type') }}
            <select v-model="kindFilter" :aria-label="wording('資料種別','Material type')" :disabled="!!busyId">
              <option value="all">{{ t('studioFilterAll') }}</option>
              <option v-for="kind in availableKinds" :key="kind" :value="kind">{{ types[kind] }}</option>
            </select>
          </label>
          <label>{{ t('pubVisibilityLabel') }}
            <select v-model="statusFilter" :disabled="!!busyId">
              <option value="all">{{ t('studioFilterAll') }}</option>
              <option value="visible">{{ t('pubVisible') }}</option>
              <option value="hidden">{{ t('pubHidden') }}</option>
              <option value="unpublished">{{ t('pubNoSnapshot') }}</option>
            </select>
          </label>
          <label>{{ t('pubSearchLabel') }}
            <input v-model="search" :disabled="!!busyId" type="search" :placeholder="t('pubSearchPlaceholder')" />
          </label>
          <label>{{ wording('公開日時（開始・JST）','Publication date from (JST)') }}
            <input v-model="rangeStart" :aria-label="wording('公開日時（開始・JST）','Publication date from (JST)')" type="datetime-local" step="1" :disabled="!!busyId" />
          </label>
          <label>{{ wording('公開日時（終了・JST）','Publication date through (JST)') }}
            <input v-model="rangeEnd" :aria-label="wording('公開日時（終了・JST）','Publication date through (JST)')" type="datetime-local" step="1" :disabled="!!busyId" />
          </label>
          <label>{{ wording('並び順','Sort order') }}
            <select v-model="sortMode" :aria-label="wording('並び順','Sort order')" :disabled="!!busyId">
              <option value="hierarchy">{{ wording('所属順','Hierarchy') }}</option>
              <option value="date-desc">{{ wording('公開日時の新しい順','Newest publication date first') }}</option>
              <option value="date-asc">{{ wording('公開日時の古い順','Oldest publication date first') }}</option>
            </select>
          </label>
        </div>
        <p v-if="dateRange.error" role="alert" class="error-text">{{ dateRange.error==='reverse' ? wording('終了日時は開始日時以降にしてください。','The end date must not precede the start date.') : wording('公開日時の範囲を確認してください。','Check the publication date range.') }}</p>
        <div class="publication-toolbar">
          <p>{{ t('pubResultsLabel') }} {{ filtered.length }} {{ t('pubResultsUnit') }}</p>
          <div class="batch-toolbar">
            <label><input type="checkbox" :checked="allVisibleSelected" :indeterminate="visibleSelected.length>0&&!allVisibleSelected" :disabled="!!busyId||loading||!filtered.length" @change="toggleVisible" /> {{ t('pubBatchSelectAll') }}</label>
            <span>{{ wording('選択','Selected') }} {{ batchSelection.length }} ({{ wording('表示中','Visible') }} {{ visibleSelected.length }})</span>
            <button type="button" class="inline-action" :disabled="batchDisabled" @click="updateBatch('publish')">{{ batchSnapshotLabel(visibleSelected) }}</button>
            <button type="button" class="inline-action" :disabled="batchDisabled" @click="updateBatch('show')">{{ t('pubBatchShow') }}</button>
            <button type="button" class="inline-action" :disabled="batchDisabled" @click="updateBatch('hide')">{{ t('pubBatchHide') }}</button>
          </div>
          <button type="button" class="inline-action" :disabled="loading || !!busyId" @click="load">{{ t('studioReload') }}</button>
        </div>
        <div v-if="hiddenSelected.length" role="status">
          {{ wording('非表示の選択：','Hidden selection: ') }}{{ hiddenSelected.map(id=>byId.has(id)?selectionDescription(byId.get(id)!):selectionTitles[id]??id).join('、') }}
          <button type="button" class="inline-action" :disabled="!!busyId" @click="releaseHidden">{{ wording('非表示の選択を解除','Clear hidden selection') }}</button>
        </div>
        <p v-if="successText" role="status">{{ successText }}</p>
        <p v-if="batchSummary && (batchSummary.failed || batchSummary.unknown)" role="status">{{ wording('失敗 '+batchSummary.failed+'件、結果未確認 '+batchSummary.unknown+'件', 'Failed: '+batchSummary.failed+', unverified: '+batchSummary.unknown) }}</p>
        <p v-if="loadedOnce && !lastLoadSucceeded && !loading" role="status">{{ wording('最新の状態を確認できません。再読込するまで更新できません。','The latest state could not be verified. Reload before making changes.') }}</p>
        <p v-if="errorText" class="error-text" role="alert">{{ errorText }}</p>
        <div v-for="[id, saved] in missingSchedules" :key="id" role="alert">
          {{ wording('削除された行の未保存日時：','Unsaved date for deleted row: ') }}{{ saved.title }} — {{ scheduled[id] }}
          <button type="button" class="inline-action" :disabled="loading || !!busyId" @click="discardSchedule(id)">{{ wording('未保存入力を破棄','Discard edits') }}</button>
        </div>
        <p v-if="loading" role="status">{{ t('pubLoading') }}</p>
        <p v-else-if="canonicalSeriesId && loadedOnce && !selectedSeriesId" role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p>
        <p v-else-if="!selectedSeriesId && !canonicalSeriesId" class="note">{{ t('searchChooseSeries') }}</p>
        <p v-else-if="!selectedSeriesId" role="status">{{ t('pubLoading') }}</p>
        <p v-else-if="!filtered.length">{{ t('pubEmpty') }}</p>
        <div v-else class="publication-table-scroller" tabindex="0" role="region" :aria-label="t('studioPublicationManagement')">
          <table class="publication-list">
            <thead><tr>
              <th scope="col">{{ wording('選択','Select') }}</th>
              <th scope="col">{{ wording('名称','Name') }}</th>
              <th scope="col">{{ wording('資料種別','Material type') }}</th>
              <th scope="col">{{ wording('所属','Parent') }}</th>
              <th scope="col">{{ wording('公開設定','Visibility setting') }}</th>
              <th scope="col">{{ wording('公開版','Published version') }}</th>
              <th scope="col">{{ wording('公開開始（JST）','Publication start (JST)') }}</th>
              <th scope="col">{{ wording('実効状態','Effective status') }}</th>
              <th scope="col">{{ wording('操作','Actions') }}</th>
            </tr></thead>
            <tbody>
            <tr v-for="node in filtered" :key="node.id" class="publication-row">
              <td><label class="batch-check"><input v-model="batchSelection" type="checkbox" :value="node.id" :disabled="!!busyId" :aria-label="selectionDescription(node)" /></label></td>
              <th scope="row" class="publication-summary">
                <h2>{{ node.draft.title }}</h2>
                <p v-if="batchResults[node.id]" :data-batch-result="batchResults[node.id]" role="status">{{ resultLabel(node.id,batchResults[node.id]!) }}</p>
                <p v-if="batchReasons[node.id]" class="error-text" role="alert">{{ node.draft.title }}：{{ batchReasons[node.id] }}</p>
                <button v-if="batchResults[node.id]==='unknown'" data-ack-unknown type="button" class="inline-action" :disabled="mutationDisabled" @click="acknowledgeUnknown(node.id)">{{ wording('確認済みとして選択解除','Acknowledge and clear selection') }}</button>
              </th>
              <td class="publication-kind">{{ types[node.kind] }}</td>
              <td class="publication-path">{{ pathTitle(node) || '—' }}</td>
              <td>{{ node.isPublic ? t('pubPublic') : t('pubPrivate') }}</td>
              <td>{{ node.published ? t('pubYes') : t('pubNo') }}</td>
              <td class="publication-date">
                <p>{{ node.publicSince === null ? t('pubUnset') : formatJstDisplay(node.publicSince, language) }}</p>
                <label class="schedule-field">{{ t('studioPublicStartDate') }} — {{ t('pubJstZoneNote') }}
                  <input v-model="scheduled[node.id]" type="datetime-local" :disabled="rowMutationDisabled(node.id) || !node.published" />
                </label>
                <button type="button" class="inline-action" :disabled="rowMutationDisabled(node.id) || !node.published || scheduleConflict(node)" @click="saveSchedule(node)">{{ t('pubSaveDate') }}</button>
                <span v-if="scheduleConflict(node)" role="alert">{{ wording('保存版が変更されました。未保存日時を保持しています。','Saved version changed. Unsaved date retained.') }}</span>
                <span v-else-if="scheduleDirty(node.id)">{{ wording('未保存','Unsaved') }}</span>
                <button v-if="scheduleDirty(node.id)" type="button" class="inline-action" :disabled="loading || !!busyId" @click="discardSchedule(node.id)">{{ wording('未保存入力を破棄','Discard edits') }}</button>
              </td>
              <td class="publication-effective-status">{{ status(node) }}</td>
              <td><div class="publication-actions">
                <button type="button" class="inline-action" :disabled="rowMutationDisabled(node.id)" @click="action(node, 'publish')">{{ t(snapshotActionLabel(node)) }}</button>
                <button type="button" class="inline-action" :disabled="rowMutationDisabled(node.id)" @click="action(node, 'visibility')">{{ node.isPublic ? t('studioHide') : t('pubMakePublic') }}</button>
                <NuxtLink :to="editorPath(node)">{{ t('pubEdit') }}</NuxtLink>
              </div></td>
            </tr>
            </tbody>
          </table>
        </div>
      </template>
  </PageFrame>
</template>

<style scoped>
.publication-toolbar { display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;align-items:flex-start;min-width:0; }
.batch-check { margin:.4rem 0; }
.batch-toolbar { display:flex;flex-wrap:wrap;gap:.3rem;min-width:0; }
.publication-filters { display:flex;flex-wrap:wrap;gap:.8rem;margin:1.25rem 0; }
.publication-filters label { flex:1 1 11rem;min-width:0; }
.publication-filters input,.publication-filters select {
  display:block;width:100%;min-width:0;margin-top:.4rem;padding:.55rem;
  color:var(--color-text-base);background:var(--color-background-input);
  border:1px solid var(--color-border-base);border-radius:var(--radius-input);
}
.publication-table-scroller { width:100%;max-width:100%;min-width:0;overflow-x:auto;margin:1rem 0; }
.publication-list { width:100%;border-collapse:collapse;text-align:left; }
.publication-list th,.publication-list td { border-bottom:1px solid var(--color-border-base);padding:.75rem .5rem;vertical-align:top; }
.publication-list thead th { white-space:nowrap; }
.publication-summary { min-width:10rem;max-width:14rem;font-weight:normal;overflow-wrap:anywhere; }
.publication-summary h2 { font-size:1.15rem;margin:.3rem 0;overflow-wrap:anywhere; }
.publication-path,.publication-effective-status { min-width:9rem;max-width:14rem;overflow-wrap:anywhere; }
.publication-date { min-width:13rem; }
.schedule-field { display:block;font-size:.8rem; }
.schedule-field input { display:block;margin:.25rem 0;width:auto;max-width:100%; }
.publication-actions { display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;min-width:11rem; }
</style>
