<script setup lang="ts">
import { snapshotActionMessages, visibilityActionMessages, individualPublicationActions, publicationDraftAncestry, publicationTargetParents } from '~/utils/publication-action';
import { adminEditPath } from '~/utils/admin-node-route';
import { localizeApiError, localizeMutationError } from '~/utils/api-error-localization';
import { matchesPublication, publicationSuccess, planPublication, savedSchedule, type PublicationPlan, type PublicationResult } from '~/utils/publication-update';
import { parseJstLocalDateTime, formatJstSeconds, parseJstRangeEnd } from '~/utils/jst-publication-time';
import type { AdminManagementNode } from '@eternalia/contracts';
import type { ReaderKind } from '~/types/reader';
import { authorPublicationStatus, useAuthorPublicationClock } from '~/utils/author-publication-status';
const { t, language } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
const route = useRoute();
const props = defineProps<{ seriesId: string }>();
const canonicalRoot = computed(() => '/admin/series/' + encodeURIComponent(props.seriesId));

interface AuthState { configured: boolean; authenticated: boolean }
const { data: auth, pending: authPending, refresh: refreshAuth } = await useFetch<AuthState>('/api/auth/me');
const nodes = ref<AdminManagementNode[]>([]);
const loading = ref(false);
const busyId = ref<string | null>(null);
const errorText = ref('');
const successText = ref('');
const { authorityNow, setServerTime, isDisposed } = useAuthorPublicationClock(() => nodes.value);
const section = ref('all');
const loadedOnce = ref(false);
const lastLoadSucceeded = ref(false);
const mutationDisabled = computed(() => !!busyId.value || loading.value || !lastLoadSucceeded.value);
const kindFilter = ref<ReaderKind | 'all'>('all');
const rangeStart = ref('');
const rangeEnd = ref('');
const sortMode = ref<'hierarchy' | 'date-desc' | 'date-asc' | 'kind' | 'status'>('hierarchy');
const dateRange = computed(() => {
  const start = rangeStart.value ? parseJstLocalDateTime(rangeStart.value) : null;
  const end = parseJstRangeEnd(rangeEnd.value);
  const error = (rangeStart.value && start === null) || (rangeEnd.value && end === null) ? 'invalid'
    : start !== null && end !== null && start > end ? 'reverse' : null;
  return { start, end, error };
});
const statusFilter = ref('all');
const readerFilter = ref('all');
function clearFilters() {
  section.value = kindFilter.value = statusFilter.value = readerFilter.value = 'all';
  search.value = rangeStart.value = rangeEnd.value = '';
}
const search = ref('');
const scheduled = reactive<Record<string, string>>({});
type ScheduleBaseline={value:string; revision:number; title:string; path?:string[]; kind?:ReaderKind};
const scheduleBaseline = reactive<Record<string,ScheduleBaseline>>({});
function captureSchedule(node:AdminManagementNode, value:string):ScheduleBaseline {
  return {value,revision:node.revision,title:displayTitle(node),path:parentTitles(node),kind:node.kind};
}
function savedDescription(saved:ScheduleBaseline) {
  const label=saved.kind?types.value[saved.kind]+' '+saved.title:saved.title;
  return {path:saved.path??[],text:label};
}
const pendingWrites = new Map<string, {plan:PublicationPlan; result:PublicationResult}>();
const invalidDate = reactive<Record<string,boolean>>({});
const dateKeys = reactive<Record<string,number>>({});
const wording = (ja:string, en:string) => language.value === 'en' ? en : ja;
function checkPartialDate(id:string,event:Event) {
  if ((event.target as HTMLInputElement).validity.badInput) onDateInput(id,event);
}
function onDateInput(id:string, event:Event) {
  invalidDate[id] = !(event.target as HTMLInputElement).validity.valid;
  successText.value = '';
}
function scheduleDirty(id:string) {
  return !!scheduleBaseline[id] && (invalidDate[id] || scheduled[id] !== scheduleBaseline[id]!.value);
}
const hasUnsavedDates = computed(() => Object.keys(scheduleBaseline).some(scheduleDirty));
const recovery=useAuthorRecovery(()=>hasUnsavedDates.value ? Object.keys(scheduleBaseline).filter(scheduleDirty).map(id=>({
  id,base:scheduleBaseline[id]!,date:scheduled[id]??'',invalid:invalidDate[id]??false,
})) : null, changes=>{
  for(const {id,base,date,invalid} of changes){
    if(!Object.hasOwn(scheduleBaseline,id))continue;
    scheduleBaseline[id]=base;scheduled[id]=date;invalidDate[id]=invalid;
  }
});
async function confirmLeave() {
  if(!hasUnsavedDates.value)return true;
  if(!await showConfirmation(t('studioUnsavedDiscard'), undefined, 'discard'))return false;
  recovery.leave();return true;
}
onBeforeRouteLeave(confirmLeave);
onBeforeRouteUpdate((to,from) => to.path === from.path || confirmLeave());
function beforeUnload(event:BeforeUnloadEvent) {
  if (!hasUnsavedDates.value) return;
  event.preventDefault();
  event.returnValue = '';
}
onMounted(() => window.addEventListener('beforeunload',beforeUnload));
onBeforeUnmount(() => window.removeEventListener('beforeunload',beforeUnload));
function scheduleConflict(node:AdminManagementNode) {
  return scheduleDirty(node.id) && scheduleBaseline[node.id]!.revision !== node.revision;
}
async function submit(plan:PublicationPlan) {
  const result = await $fetch<PublicationResult>('/api/admin/nodes/'+encodeURIComponent(plan.node.id)+'/'+plan.endpoint,
    {method:'POST',body:plan.body});
  pendingWrites.set(plan.node.id,{plan,result});
  return result;
}
function reconcileSchedule(incoming:AdminManagementNode[]) {
  const ids = new Set(incoming.map(node => node.id));
  for (const node of incoming) {
    const id = node.id, value = savedSchedule(node);
    const pending = pendingWrites.get(id);
    const verified = pending && matchesPublication(pending.plan,pending.result,node);
    const applied = verified && pending.plan.submitted !== undefined && !invalidDate[id] && scheduled[id] === pending.plan.submitted;
    if (!scheduleDirty(id) || (verified && scheduleBaseline[id]?.revision === pending.plan.node.revision)) {
      if (!scheduleDirty(id) || applied) scheduled[id] = value;
      scheduleBaseline[id] = captureSchedule(node,value);
    }
    pendingWrites.delete(id);
  }
  for (const id of Object.keys(scheduleBaseline)) {
    if (ids.has(id)) continue;
    pendingWrites.delete(id);
    if (!scheduleDirty(id)) { delete scheduled[id]; delete scheduleBaseline[id]; }
  }
}
const missingSchedules = computed(() => Object.entries(scheduleBaseline).filter(([id]) => !nodes.value.some(node => node.id === id) && scheduleDirty(id)));
async function discardSchedule(id:string) {
  const current=byId.value.get(id), saved=scheduleBaseline[id];
  if(!saved)return;
  const target=current?targetDetail(current):savedDescription(saved);
  if (busyId.value || loading.value || !await showConfirmation(wording('この行の未保存日時を破棄しますか？','Discard unsaved date in this row?'), [target], 'discard')) return;
  if (busyId.value || loading.value) return;
  const node = nodes.value.find(item => item.id === id);
  pendingWrites.delete(id);
  delete invalidDate[id];
  dateKeys[id] = (dateKeys[id] ?? 0) + 1;
  if (node) {
    const value = savedSchedule(node);
    scheduled[id] = value;
    scheduleBaseline[id] = captureSchedule(node,value);
  } else { delete scheduled[id]; delete scheduleBaseline[id]; }
}
const batchSelection=ref<string[]>([]);
const batchResults=reactive<Record<string,'success'|'failed'|'unknown'>>({});
const batchOperations=reactive<Record<string,ReturnType<typeof visibilityActionMessages>>>({});
const selectionTitles=reactive<Record<string,{path:string[];text:string}>>({});
const batchReasons=reactive<Record<string,string>>({});
const batchSummary=ref<{failed:number;unknown:number}|null>(null);
function rowMutationDisabled(id:string) {
  return mutationDisabled.value || batchResults[id] === 'unknown';
}
watch(batchSelection,ids=>{
  for(const id of ids){const node=nodes.value.find(n=>n.id===id);if(node)selectionTitles[id]=targetDetail(node);}
});

const types = computed<Record<ReaderKind, string>>(() => ({
  series: t('studioKindSeries'), volume: t('studioKindVolume'), part: t('studioKindPart'), chapter: t('chapter'),
  category: t('studioKindCategory'), tip: t('tip'), tipSection: t('tipSection'),
  language: t('studioKindLanguage'), word: t('word'), grammar: t('grammar'),
  periodization: t('studioKindPeriodization'), event: t('event'),
}));
const sections: Record<string, ReaderKind[]> = {
  all: ['volume', 'part', 'chapter', 'category', 'tip', 'tipSection', 'language', 'word', 'grammar', 'periodization', 'event'],
  stories: ['volume', 'part', 'chapter'],
  tips: ['category', 'tip', 'tipSection'],
  dictionaries: ['language', 'word', 'grammar'],
  timeline: ['periodization', 'event'],
};
const availableKinds = computed(() => sections[section.value] ?? []);
watch(section, () => { kindFilter.value = 'all'; });
const byId = computed(() => new Map(nodes.value.map(node => [node.id, node])));
const canonicalSeries = computed(() => {
  const node = byId.value.get(props.seriesId);
  return auth.value?.authenticated && node?.kind === 'series' && node.parentId === null ? node : undefined;
});
const selectedSeriesId = computed(() => canonicalSeries.value?.id ?? '');
const backPath = computed(() => canonicalSeries.value ? canonicalRoot.value : '/admin/series');
const breadcrumbs = computed(() => [
  { label: t('home'), to: '/' },
  { label: t('adminHome'), to: '/admin' },
  { label: t('studioKindSeries'), to: '/admin/series' },
  ...(canonicalSeries.value ? [{ label: canonicalSeries.value.draft.title, to: canonicalRoot.value }] : []),
  { label: t('studioPublicationManagement') },
]);
function sectionForKind(kind: ReaderKind): string {
  if (kind === 'series') return 'all';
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
function ancestry(node: AdminManagementNode): AdminManagementNode[] {
  return publicationDraftAncestry(node, byId.value);
}
function status(node: AdminManagementNode) {
  return authorPublicationStatus(node, byId.value, authorityNow.value).label;
}
function published(node: AdminManagementNode) {
  return status(node) === 'pubVisible';
}
const hasItems=computed(()=>nodes.value.some(node=>node.kind!=='series' && ancestry(node)[0]?.id===selectedSeriesId.value));
const filtered = computed(() => nodes.value.filter(node => {
  // Public management is per-series. Never interleave unrelated worlds.
  if (!selectedSeriesId.value || ancestry(node)[0]?.id !== selectedSeriesId.value) return false;
  if (node.kind === 'series') return false;
  if (!sections[section.value]?.includes(node.kind)) return false;
  if (kindFilter.value !== 'all' && node.kind !== kindFilter.value) return false;
  const { start, end, error } = dateRange.value;
  if (!error && (start !== null || end !== null)) {
    if (node.publicSince === null || (start !== null && node.publicSince < start) || (end !== null && node.publicSince > end)) return false;
  }
  if (search.value.trim()) {
    const needle = search.value.trim().toLocaleLowerCase();
    if (!ancestry(node).slice(1).some(part => part.draft.title.toLocaleLowerCase().includes(needle))) return false;
  }
  if (statusFilter.value !== 'all' && publication(node).ownState !== statusFilter.value) return false;
  if (readerFilter.value === 'visible' && !published(node)) return false;
  if (readerFilter.value === 'hidden' && publication(node).readState !== 'restricted') return false;
  return true;
}).sort((a, b) => {
  if (sortMode.value === 'kind') {
    const difference = availableKinds.value.indexOf(a.kind) - availableKinds.value.indexOf(b.kind);
    if (difference) return difference;
  }
  if (sortMode.value === 'status') {
    const order = ['public','private','unpublished'];
    const rank = (node:AdminManagementNode) => order.indexOf(publication(node).ownState);
    const difference = rank(a)-rank(b);
    if (difference) return difference;
  }
  if (sortMode.value === 'date-asc' || sortMode.value === 'date-desc') {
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
const {displayTitle}=useAdminTitles(byId);
const {publication,ownColumn,readerColumn}=usePublicationLabels(byId,authorityNow);
const {remember}=useEditorReturn();
const advancedOpen = ref(false);
const dateRows=reactive(new Set<string>());
function toggleDate(id:string,event:Event){
  if((event.currentTarget as HTMLDetailsElement).open)dateRows.add(id);else dateRows.delete(id);
}
const filterState=useState<Record<string,{section:string;kind:typeof kindFilter.value;status:string;reader:string;start:string;end:string;
  search:string;sort:typeof sortMode.value;advanced:boolean;open:string[];focus:string;index:number;y:number}>>('author-publication-state',()=>({}));
const pageKey=route.fullPath;
onBeforeRouteLeave((_to,from)=>{
  if(!auth.value?.authenticated||!lastLoadSucceeded.value||from.fullPath!==pageKey)return;
  const focus=document.activeElement?.closest<HTMLElement>('[data-publication]')?.dataset.publication??'';
  filterState.value??={};
  filterState.value[pageKey]={section:section.value,kind:kindFilter.value,status:statusFilter.value,reader:readerFilter.value,start:rangeStart.value,
    end:rangeEnd.value,search:search.value,sort:sortMode.value,advanced:advancedOpen.value,open:[...dateRows],focus,
    index:filtered.value.findIndex(n=>n.id===focus),y:window.scrollY};
});
function editorPath(node: AdminManagementNode): string {
  return adminEditPath(selectedSeriesId.value,node.kind,node.id,node.parentId);
}
function parentTitles(node:AdminManagementNode){
  return publicationTargetParents(node,byId.value,false).map(item=>displayTitle(item));
}
async function load(): Promise<boolean> {
  if (!auth.value?.authenticated) return false;
  loading.value = true;
  lastLoadSucceeded.value = false;
  errorText.value = '';
  try {
    const response = await $fetch.raw<AdminManagementNode[]>('/api/admin/series/'+encodeURIComponent(props.seriesId)+'/publication');
    const incoming = response._data;
    const sampled = Number(response.headers.get('X-Eternalia-Server-Time'));
    if (!Array.isArray(incoming) || !Number.isSafeInteger(sampled) || sampled <= 0) throw new Error('Missing server time');
    if (isDisposed()) return false;
    nodes.value = incoming;
    reconcileSchedule(incoming);
    setServerTime(sampled);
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
  await recovery.start('publication:'+props.seriesId);
  const stored=filterState.value?.[pageKey];
  if(stored){
    delete filterState.value[pageKey];
    section.value=stored.section;await nextTick();
    kindFilter.value=stored.kind;statusFilter.value=stored.status;readerFilter.value=stored.reader;
    rangeStart.value=stored.start;rangeEnd.value=stored.end;search.value=stored.search;sortMode.value=stored.sort;
    advancedOpen.value=stored.advanced;
    for(const id of stored.open)dateRows.add(id);
    await nextTick();
    window.scrollTo({top:stored.y,behavior:'instant'});
    const rows=Array.from(document.querySelectorAll<HTMLElement>('[data-publication]'));
    const row=rows.find(el=>el.dataset.publication===stored.focus)??rows[Math.min(stored.index,rows.length-1)];
    row?.querySelector<HTMLElement>('.publication-summary a')?.focus({preventScroll:true});
    row?.scrollIntoView({block:'nearest',behavior:'instant'});
    return;
  }
  const requestedTarget = typeof route.query.target === 'string' ? byId.value.get(route.query.target) : undefined;
  if (requestedTarget && requestedTarget.kind !== 'series' && selectedSeriesId.value && ancestry(requestedTarget)[0]?.id === selectedSeriesId.value) {
    section.value = sectionForKind(requestedTarget.kind);
    dateRows.add(requestedTarget.id);
    await nextTick();
    const target=document.querySelector<HTMLElement>('[data-publication="'+requestedTarget.id+'"]');
    target?.scrollIntoView({block:'center',behavior:'instant'});
    target?.querySelector<HTMLElement>('.publication-date input[type=text]')?.focus({preventScroll:true});
  }
});
const visibleSelected=computed(()=>filtered.value.filter(n=>batchSelection.value.includes(n.id)));
const hiddenSelected=computed(()=>batchSelection.value.filter(id=>!filtered.value.some(n=>n.id===id)));
const changedSelectionCount=computed(()=>batchSelection.value.filter(scheduleDirty).length);
const batchDateLabel=computed(()=>wording('選択行の日時を保存','Save dates for selected rows'));
function scheduleAdmissionReason(node:AdminManagementNode):string {
  if(batchResults[node.id]==='unknown')return wording('結果を再読込して確認してください。','Reload and acknowledge the unverified result.');
  if(invalidDate[node.id])return t('studioPublicationDateFormat');
  if(!node.published)return t('pubPublishFirst');
  if(scheduleConflict(node))return wording('別の画面で変更されました。日時を確認してください。','This item has changed. Review the date.');
  if(!scheduleDirty(node.id))return wording('日時の変更がありません。','No date change.');
  const input=scheduled[node.id];
  if(input&&parseJstLocalDateTime(input)===null)return t('pubDateRequired');
  return '';
}
function selectedTarget(id:string) {
  const node=byId.value.get(id);
  return node?targetDetail(node):selectionTitles[id]??{path:[],text:t('apiErrorNotFound')};
}
const scheduleProblems=computed(()=>batchSelection.value.flatMap(id=>{
  const node=visibleSelected.value.find(item=>item.id===id);
  const reason=node?scheduleAdmissionReason(node):wording('現在の表示対象外です。','Not currently visible.');
  return reason?[{id,description:selectedTarget(id),reason}]:[];
}));
const allVisibleSelected=computed(()=>filtered.value.length>0&&visibleSelected.value.length===filtered.value.length);
const batchDisabled=computed(()=>mutationDisabled.value||!!dateRange.value.error||!batchSelection.value.length||hiddenSelected.value.length>0||batchSelection.value.some(id=>batchResults[id]==='unknown'));
// Apply the same scope and readback guards to every batch command. If only
// some dates changed, review the entire selection before sending anything.
const scheduleBatchDisabled=computed(()=>batchDisabled.value||!changedSelectionCount.value);
function toggleVisible() {
  const visible=new Set(filtered.value.map(n=>n.id));
  batchSelection.value=allVisibleSelected.value?batchSelection.value.filter(id=>!visible.has(id)):[...new Set([...batchSelection.value,...visible])];
}
function releaseHidden(){batchSelection.value=batchSelection.value.filter(id=>!hiddenSelected.value.includes(id));}
function batchSnapshotLabel(targets: readonly AdminManagementNode[]) {
  const privateWord=targets.filter(n=>n.kind==='word'&&!n.isPublic).length;
  if (!privateWord) return t('pubBatchPublish');
  if (privateWord === targets.length) return t('pubActionPrivateApply');
  return wording('原稿を公開（非公開の単語は原稿のみ反映）','Publish drafts and keep private words private');
}
function resultLabel(id:string,state:'success'|'failed'|'unknown') {
  const operation = batchOperations[id];
  if(state==='success'&&operation?.success)return t(operation.success);
  const status = state==='failed'?wording('変更失敗','Failed'):wording('結果未確認（再読込して確認してください）','Unverified result (reload and check)');
  return operation?t(operation.label)+' - '+status:status;
}
function operationSuccessSummary(ids: readonly string[]) {
  const counts = new Map<ReturnType<typeof snapshotActionMessages>['success'],number>();
  for(const id of ids){const key=batchOperations[id]?.success;if(key)counts.set(key,(counts.get(key)??0)+1);}
  return [...counts].map(([key,count])=>wording(count+t('pubResultsUnit')+'：',count+' '+t('pubResultsUnit')+' - ')+t(key)).join(' - ');
}
function selectionDescription(node:AdminManagementNode) {
  const {path,text}=targetDetail(node);
  return [...path,text].join(' › ');
}
function rowAction(node:AdminManagementNode,action:string) {
  return action+' - '+selectionDescription(node);
}
function targetDetail(node:AdminManagementNode,description=''){
  const text=types.value[node.kind]+' '+displayTitle(node);
  return {path:parentTitles(node),text:description?text+' - '+description:text};
}
function targetDescription(node:AdminManagementNode, plan:PublicationPlan | null) {
  const start = plan?.serverTime ? t('pubNow') : (plan?.submitted ?? savedSchedule(node)) || t('pubUnset');
  return t('pubDateLabel')+formatJstSeconds(start)+' (JST)';
}
function planFor(node:AdminManagementNode, kind:'publish'|'show'|'hide'|'schedule') {
  const plan=planPublication(node,kind,scheduled[node.id] ?? savedSchedule(node),!!invalidDate[node.id]);
  if(plan?.capture&&plan.isPublic&&plan.body.publicSince!==null&&authorityNow.value!==null&&plan.body.publicSince>authorityNow.value)
    return {...plan,body:{...plan.body,reservation:true}};
  return plan;
}
async function updateBatch(kind:'publish'|'show'|'hide'|'schedule') {
  const dates=kind==='schedule';
  if((dates?scheduleBatchDisabled.value:batchDisabled.value)||!auth.value?.authenticated)return;
  // Capture the exact visible selection before confirmation. Changes to a
  // filter or an external revision can never silently add/remove a target.
  const chosen=visibleSelected.value.slice();
  if(!chosen.length)return;
  busyId.value='batch';
  try {
    if(dates&&scheduleProblems.value.length){
      await showConfirmation(wording('保存できない選択行があります。対象を見直してください。','Some selected rows cannot be saved. Review the selection.'),
        scheduleProblems.value.map(({description,reason})=>({...description,text:description.text+' - '+reason})),
        {accept:wording('対象を見直す','Review selection'),cancel:t('dialogCancel')});
      return;
    }
    const verb=dates?batchDateLabel.value:kind==='publish'?batchSnapshotLabel(chosen):kind==='show'?t('pubBatchShow'):t('pubBatchHide');
    const impact=dates
      ?wording('原稿と公開設定は変更しません。','The draft and visibility will not change.')
      :wording('対象ごとの操作内容を確認してください。','Review the action for each selected item.');
    const operations=chosen.map(node=>{
      const plan=planFor(node,kind);
      const messages:ReturnType<typeof visibilityActionMessages>=dates
        ?{label:'pubSaveDate',confirmation:'pubDateLabel',success:'pubDateSaved'}
        :kind==='publish'?snapshotActionMessages(node):visibilityActionMessages(node,kind==='show');
      return {node,messages,plan};
    });
    const blocked = operations.find(({node,plan,messages}) => messages.success !== null &&
      (!plan || (plan.submitted !== undefined && scheduleConflict(node))));
    if (blocked) {
      errorText.value = selectionDescription(blocked.node)+' - '+(blocked.plan ? t('apiErrorConflict') : t('studioPublicationDateFormat'));
      return;
    }
    const details=operations.map(({node,messages,plan})=>targetDetail(node,dates
      ?wording('変更前：','Before: ')+(formatJstSeconds(savedSchedule(node))||t('pubUnset'))+
        ' → '+wording('変更後：','After: ')+(formatJstSeconds(plan?.submitted??'')|| (node.isPublic?wording('サーバー現在時刻','Current server time'):t('pubUnset')))+
        ' (JST) - '+wording('公開設定維持：','Keep visibility: ')+(node.isPublic?t('pubPublic'):t('pubPrivate'))
      :targetDescription(node,plan)+' - '+t(messages.label)+' - '+t(messages.confirmation)));
    if(!await showConfirmation(verb+' ('+chosen.length+' '+t('pubResultsUnit')+') - '+impact,details,
      {accept:verb,cancel:t('dialogCancel'),danger:kind==='hide'}))return;
    errorText.value='';successText.value='';batchSummary.value=null;
    const completed = new Map<string,{plan:PublicationPlan;result:PublicationResult}>();
    for(const {node,messages,plan} of operations){
      delete batchResults[node.id];
      delete batchReasons[node.id];
      batchOperations[node.id]=messages;
      if(messages.success===null || !plan){batchResults[node.id]='failed';batchReasons[node.id]=t('pubPublishFirst');continue;}
      try{
        completed.set(node.id,{plan,result:await submit(plan)});
      }catch(error:unknown){
        const code=(error as {statusCode?:number;status?:number})?.statusCode??(error as {status?:number})?.status;
        batchResults[node.id]=typeof code==='number'&&code>=400&&code<500?'failed':'unknown';
        if(batchResults[node.id]==='failed')batchReasons[node.id]=localizeApiError(error, language.value, t, (dates?t('pubDateSaveFailed'):t('pubUpdateFailed')));
      }
    }
    const loaded=await load();
    const verified:string[]=[];
    for(const [id,{plan,result}] of completed) {
      const success = loaded && matchesPublication(plan,result,byId.value.get(id));
      batchResults[id] = success ? 'success' : 'unknown';
      if (success) {
        verified.push(id);
        const operation = batchOperations[id];
        if (operation?.success) operation.success = publicationSuccess(plan,authorityNow.value,operation.success);
      }
    }
    batchSelection.value=batchSelection.value.filter(id=>!verified.includes(id));
    successText.value=verified.length?operationSuccessSummary(verified):'';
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
  delete batchOperations[id];
  batchSelection.value=batchSelection.value.filter(value=>value!==id);
}
function snapshotName(node:AdminManagementNode){
  return node.kind==='word'&&!node.isPublic?t('pubActionPrivateApply'):wording('原稿を公開','Publish draft');
}
function visibilityName(node:AdminManagementNode){
  return node.isPublic?t('studioHide'):wording('公開に戻す','Restore public access');
}
async function action(node: AdminManagementNode, kind: 'publish' | 'visibility' | 'schedule') {
  if (rowMutationDisabled(node.id)) return;
  const op = kind === 'visibility' ? (node.isPublic ? 'hide' : 'show') : kind;
  const plan = planFor(node,op);
  if (!plan) { errorText.value = t('studioPublicationDateFormat'); return; }
  if (plan.submitted !== undefined && scheduleConflict(node)) { errorText.value = t('apiErrorConflict'); return; }
  const operation = kind === 'schedule' ? null :
    kind === 'publish' ? snapshotActionMessages(node) : visibilityActionMessages(node,!node.isPublic);
  if (operation?.success === null) { errorText.value = t('pubPublishFirst'); return; }
  if (operation && !await showConfirmation(t(operation.confirmation), [targetDetail(node,targetDescription(node,plan))],
    {accept:kind==='publish'?snapshotName(node):visibilityName(node),cancel:t('dialogCancel'),danger:op==='hide'})) return;
  if (rowMutationDisabled(node.id)) return;
  busyId.value = node.id;
  errorText.value = '';
  successText.value = '';
  delete batchResults[node.id];
  delete batchReasons[node.id];
  try {
    const result = await submit(plan);
    if (!await load() || !matchesPublication(plan,result,byId.value.get(node.id))) {
      errorText.value = t('studioPostUpdateRefreshError');
      return;
    }
    successText.value = t(publicationSuccess(plan,authorityNow.value,operation?.success ?? 'pubDateSaved'));
  } catch (error: unknown) {
    errorText.value = localizeMutationError(error,language.value,t,
      t(kind==='schedule' ? 'pubDateSaveFailed' : 'pubUpdateFailed'),t('apiMutationResultUnknown'));
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <PageFrame :items="breadcrumbs">
    <PageTitle :title="t('studioPublicationManagement')">
      <template #tools>
        <ActionButton v-if="auth?.authenticated" icon :title="t('studioReload')" :aria-label="t('studioReload')" :disabled="loading||!!busyId" @click="load">
          <i class="bi bi-arrow-clockwise" aria-hidden="true" />
        </ActionButton>
      </template>
      <template #actions>
        <NuxtLink :to="backPath">{{ wording('シリーズ管理へ戻る', 'Back to series management') }}</NuxtLink>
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
          <label>{{ t('pubSectionLabel') }}
            <select v-model="section" :aria-label="t('pubSectionLabel')" :disabled="!selectedSeriesId || !!busyId">
              <option value="all">{{ t('studioFilterAll') }}</option>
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
              <option value="unpublished">{{ t('studioUnpublished') }}</option>
              <option value="public">{{ t('pubPublic') }}</option>
              <option value="private">{{ t('pubPrivate') }}</option>
            </select>
          </label>
          <label>{{ wording('閲覧可否','Reader access') }}
            <select v-model="readerFilter" :disabled="!!busyId">
              <option value="all">{{ t('studioFilterAll') }}</option>
              <option value="visible">{{ wording('可','Yes') }}</option>
              <option value="hidden">{{ wording('不可','No') }}</option>
            </select>
          </label>
          <label><i class="bi bi-search filter-icon" aria-hidden="true" />{{ t('pubSearchLabel') }}
            <input v-model="search" :disabled="!!busyId" type="search" :placeholder="t('pubSearchPlaceholder')" />
          </label>
          <label>{{ wording('並び順','Sort order') }}
            <select v-model="sortMode" :aria-label="wording('並び順','Sort order')" :disabled="!!busyId">
              <option value="hierarchy">{{ wording('所属順','Hierarchy') }}</option>
              <option value="kind">{{ wording('資料種別順','Material type') }}</option>
              <option value="status">{{ wording('公開状態順','Publication status') }}</option>
              <option value="date-desc">{{ wording('公開日時の新しい順','Newest publication date first') }}</option>
              <option value="date-asc">{{ wording('公開日時の古い順','Oldest publication date first') }}</option>
            </select>
          </label>
          <div class="publication-range">
            <details class="advanced-filters" :open="advancedOpen" @toggle="advancedOpen=($event.target as HTMLDetailsElement).open">
              <summary><i class="bi bi-sliders filter-icon" aria-hidden="true" />{{ wording('詳細条件','More filters') }}</summary>
              <div class="range-fields">
                <div class="date-filter">{{ wording('公開日時（開始・JST）','Publication date from (JST)') }}
                  <JstDateTimeField v-model="rangeStart" :label="wording('公開日時（開始・JST）','Publication date from (JST)')" :disabled="!!busyId" />
                </div>
                <div class="date-filter">{{ wording('公開日時（終了・JST）','Publication date through (JST)') }}
                  <JstDateTimeField v-model="rangeEnd" :label="wording('公開日時（終了・JST）','Publication date through (JST)')" :disabled="!!busyId" />
                </div>
              </div>
            </details>
            <div v-if="rangeStart || rangeEnd" class="active-range">
              <span>{{ wording('公開日時','Publication date') }} (JST) {{ formatJstSeconds(rangeStart) || '…' }} – {{ formatJstSeconds(rangeEnd) || '…' }}</span>
              <ActionButton :disabled="!!busyId" @click="rangeStart='';rangeEnd=''">{{ wording('日時条件を解除','Clear date range') }}</ActionButton>
            </div>
          </div>
        </div>
        <p v-if="dateRange.error" role="alert" class="error-text">{{ dateRange.error==='reverse' ? wording('終了日時は開始日時以降にしてください。','The end date must not precede the start date.') : wording('公開日時の範囲を確認してください。','Check the publication date range.') }}</p>
        <div class="publication-toolbar">
          <p>{{ t('pubResultsLabel') }} {{ filtered.length }} {{ t('pubResultsUnit') }}</p>
          <div class="batch-toolbar">
            <label><input type="checkbox" :checked="allVisibleSelected" :indeterminate="visibleSelected.length>0&&!allVisibleSelected" :disabled="!!busyId||loading||!filtered.length" @change="toggleVisible" /> {{ t('pubBatchSelectAll') }}</label>
            <template v-if="batchSelection.length">
              <span role="status">{{ wording('選択','Selected') }} {{ batchSelection.length }} - {{ wording('表示中','Visible') }} {{ visibleSelected.length }} - {{ wording('日時変更','Dates changed') }} {{ changedSelectionCount }}</span>
              <ActionButton :disabled="batchDisabled" @click="updateBatch('publish')">{{ batchSnapshotLabel(visibleSelected) }}</ActionButton>
              <ActionButton :disabled="batchDisabled" @click="updateBatch('show')">{{ t('pubBatchShow') }}</ActionButton>
              <ActionButton tone="danger" :disabled="batchDisabled" @click="updateBatch('hide')">{{ t('pubBatchHide') }}</ActionButton>
              <ActionButton :disabled="scheduleBatchDisabled" @click="updateBatch('schedule')">{{ batchDateLabel }}</ActionButton>
              <details v-if="scheduleProblems.length && !hiddenSelected.length" class="batch-date-problems">
                <summary>{{ wording('日時を保存できない項目','Dates that cannot be saved') }} ({{ scheduleProblems.length }})</summary>
                <ul><li v-for="problem in scheduleProblems" :key="problem.id"><AdminTarget v-bind="problem.description" /> - {{ problem.reason }}</li></ul>
              </details>
            </template>
          </div>
        </div>
        <div v-if="hiddenSelected.length" class="hidden-selection" role="status">
          {{ wording('非表示の選択：','Hidden selection: ') }}
          <ul><li v-for="id in hiddenSelected" :key="id"><AdminTarget v-bind="selectedTarget(id)" /></li></ul>
          <ActionButton :disabled="!!busyId" @click="releaseHidden">{{ wording('非表示の選択を解除','Clear hidden selection') }}</ActionButton>
        </div>
        <p v-if="successText" class="status-success" role="status">{{ successText }}</p>
        <p v-if="batchSummary && (batchSummary.failed || batchSummary.unknown)" role="status">{{ wording('失敗 '+batchSummary.failed+'件、結果未確認 '+batchSummary.unknown+'件', 'Failed: '+batchSummary.failed+', unverified: '+batchSummary.unknown) }}</p>
        <p v-if="loadedOnce && !lastLoadSucceeded && !loading" role="status">{{ wording('最新の状態を確認できません。再読込するまで更新できません。','The latest state could not be verified. Reload before making changes.') }}</p>
        <AuthorRecoveryNotice :recovery="recovery" :disabled="mutationDisabled" />
        <p v-if="errorText" class="error-text" role="alert">{{ errorText }}</p>
        <div v-for="[id, saved] in missingSchedules" :key="id" role="alert">
          {{ wording('削除された行の未保存日時：','Unsaved date for deleted row: ') }}<AdminTarget v-bind="savedDescription(saved)" /> - {{ formatJstSeconds(scheduled[id]??'') }}
          <ActionButton tone="danger" :aria-label="wording('未保存入力を破棄','Discard edits')+' - '+[...(saved.path??[]),savedDescription(saved).text].join(' › ')" :disabled="loading || !!busyId" @click="discardSchedule(id)">{{ wording('未保存入力を破棄','Discard edits') }}</ActionButton>
        </div>
        <ReadingSkeleton v-if="loading || (!loadedOnce && !errorText)" :label="t('pubLoading')" />
        <p v-else-if="loadedOnce && !selectedSeriesId" role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p>
        <div v-else-if="selectedSeriesId && lastLoadSucceeded && !hasItems">
          <p role="status">{{ wording('公開を管理できる項目はまだありません。','There are no items to publish yet.') }}</p>
          <ActionButton :to="backPath">{{ wording('シリーズ管理で項目を作成','Create items in series management') }}</ActionButton>
        </div>
        <div v-else-if="selectedSeriesId && lastLoadSucceeded && !filtered.length">
          <p role="status">{{ t('pubEmpty') }}</p>
          <ActionButton :disabled="!!busyId" @click="clearFilters">{{ t('readerClearFilters') }}</ActionButton>
        </div>
        <div v-else-if="selectedSeriesId" class="publication-table-scroller management-table-scroll" tabindex="0" role="region" :aria-label="t('studioPublicationManagement')">
          <table class="publication-list management-table">
            <thead><tr>
              <th scope="col">{{ wording('選択','Select') }}</th>
              <th scope="col">{{ wording('名称','Name') }}</th>
              <th scope="col">{{ wording('資料種別','Material type') }}</th>
              <th scope="col">{{ wording('所属','Parent') }}</th>
              <th scope="col"><span class="visually-hidden">{{ ownColumn }}</span></th>
              <th scope="col">{{ wording('公開開始（JST）','Publication start (JST)') }}</th>
              <th scope="col"><span class="visually-hidden">{{ readerColumn }}</span></th>
              <th scope="col">{{ wording('操作','Actions') }}</th>
            </tr></thead>
            <tbody>
            <tr v-for="node in filtered" :key="node.id" class="publication-row" :data-publication="node.id">
              <td><label class="batch-check"><input v-model="batchSelection" type="checkbox" :value="node.id" :disabled="!!busyId" :aria-label="selectionDescription(node)" /></label></td>
              <th scope="row" class="publication-summary">
                <div class="publication-name">
                  <h2>{{ displayTitle(node) }}</h2>
                  <ActionButton :to="editorPath(node)" tone="accent" icon @click="remember(editorPath(node))"
                    :aria-label="rowAction(node,t('pubEdit'))" :title="t('pubEdit')"><i class="bi bi-pencil-square" aria-hidden="true" /></ActionButton>
                </div>
                <p v-if="batchResults[node.id]" :data-batch-result="batchResults[node.id]" role="status">{{ resultLabel(node.id,batchResults[node.id]!) }}</p>
                <p v-if="batchReasons[node.id]" class="error-text" role="alert">{{ displayTitle(node) }}：{{ batchReasons[node.id] }}</p>
                <ActionButton v-if="batchResults[node.id]==='unknown'" data-ack-unknown :aria-label="rowAction(node,wording('確認済みとして選択解除','Acknowledge and clear selection'))" :disabled="mutationDisabled" @click="acknowledgeUnknown(node.id)">{{ wording('確認済みとして選択解除','Acknowledge and clear selection') }}</ActionButton>
              </th>
              <td class="publication-kind">{{ types[node.kind] }}</td>
              <td class="publication-path">
                <span v-if="!parentTitles(node).length">—</span>
                <span v-for="(part,i) in parentTitles(node)" :key="i"><i v-if="i" class="bi bi-chevron-right" aria-hidden="true" />{{ part }}</span>
              </td>
              <td class="publication-own" :aria-label="ownColumn+' '+publication(node).own">
                <PublicationStatus :value="publication(node).ownState">{{ publication(node).own }}</PublicationStatus>
                <small v-if="publication(node).timing">{{ publication(node).timing }}</small>
              </td>
              <td class="publication-date">
                <details :open="dateRows.has(node.id)" @toggle="toggleDate(node.id,$event)">
                <summary :aria-label="rowAction(node,wording('公開日時','Publication date')+' (JST)'+(scheduleDirty(node.id)?' *':''))">{{ wording('公開日時','Publication date') }} (JST){{ scheduleDirty(node.id)?' *':'' }}</summary>
                <div class="schedule-field">
                  <JstDateTimeField :key="dateKeys[node.id]" v-model="scheduled[node.id]"
                    :label="rowAction(node,t('studioPublicStartDate')+' JST')" :disabled="rowMutationDisabled(node.id)"
                    @invalid="invalidDate[node.id]=$event;successText=''" />
                </div>
                <ActionButton variant="solid" :aria-label="rowAction(node,t('pubSaveDate'))"
                  :disabled="rowMutationDisabled(node.id) || invalidDate[node.id] || !node.published || !scheduleDirty(node.id) || scheduleConflict(node)" @click="action(node,'schedule')">{{ t('pubSaveDate') }}</ActionButton>
                <span v-if="invalidDate[node.id]" role="alert">{{ t('studioPublicationDateFormat') }}</span>
                <span v-else-if="node.isPublic && scheduleDirty(node.id) && !scheduled[node.id]">{{ t('pubClearHelp') }}</span>
                <span v-if="scheduleConflict(node)" role="alert">{{ wording('別の画面で変更されました。未保存日時を保持しています。','This item has changed. Unsaved date retained.') }}</span>
                <span v-else-if="scheduleDirty(node.id)">{{ wording('未保存','Unsaved') }}</span>
                <ActionButton v-if="scheduleDirty(node.id)" tone="danger"
                  :aria-label="rowAction(node,wording('未保存入力を破棄','Discard edits'))" :disabled="loading || !!busyId" @click="discardSchedule(node.id)">{{ wording('未保存入力を破棄','Discard edits') }}</ActionButton>
                </details>
              </td>
              <td class="publication-effective-status" :aria-label="publication(node).name">
                <PublicationStatus :value="publication(node).readState">{{ publication(node).value }}</PublicationStatus>
                <small v-if="publication(node).reason">{{ publication(node).reason }}</small>
              </td>
              <td><div class="publication-actions">
                <ActionButton v-if="individualPublicationActions(node).snapshot" icon :disabled="rowMutationDisabled(node.id)"
                  :aria-label="rowAction(node,snapshotName(node))" :title="snapshotName(node)" @click="action(node,'publish')"><i class="bi bi-broadcast" aria-hidden="true" /></ActionButton>
                <ActionButton v-if="individualPublicationActions(node).visibility" icon :disabled="rowMutationDisabled(node.id)"
                  :aria-label="rowAction(node,visibilityName(node))" :tone="node.isPublic ? 'danger' : undefined" :title="visibilityName(node)" @click="action(node,'visibility')"><i :class="node.isPublic?'bi bi-ban':'bi bi-broadcast'" aria-hidden="true" /></ActionButton>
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
.batch-date-problems { flex-basis:100%; min-width:0; overflow-wrap:anywhere; }
.batch-date-problems summary { width:fit-content; min-height:44px; cursor:pointer; }
.batch-check { margin:.4rem 0; }
.batch-toolbar { display:flex;flex-wrap:wrap;gap:var(--space-action-gap);min-width:0; }
.publication-filters { display:flex;flex-wrap:wrap;gap:var(--space-field-group-gap);margin:1.25rem 0; }
.publication-range {flex:1 1 100%;min-width:0;}
.advanced-filters summary {cursor:pointer;min-height:44px;padding-block:.6rem;width:fit-content;}
.range-fields,.active-range {display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-field-group-gap);overflow-wrap:anywhere;}
.date-filter,.publication-filters label { flex:1 1 11rem;min-width:0; }
.publication-summary { min-width:10rem;max-width:14rem;font-weight:normal;overflow-wrap:anywhere; }
.publication-name { display:flex; align-items:center; gap:var(--space-action-gap); min-width:0; }
.publication-summary h2 { min-width:0; font-size:1.15rem;margin:.3rem 0;overflow-wrap:anywhere; }
.publication-path,.publication-effective-status { min-width:9rem;max-width:14rem;overflow-wrap:anywhere; }
.publication-path i {margin-inline:var(--space-action-gap);}
.publication-date { min-width:7rem; }
.publication-date summary {cursor:pointer;min-height:44px;display:list-item;padding-block:.6rem;}
.publication-date details[open] {min-width:0;max-width:100%;}
.publication-row small {display:block;overflow-wrap:anywhere;}
.publication-row {scroll-margin-top:calc(var(--header-height,5rem) + 1rem);}
.schedule-field { display:block;font-size:.8rem; }
.schedule-field input { display:block;margin:.25rem 0;width:auto;max-width:100%; }
.publication-actions { display:flex;flex-wrap:wrap;gap:var(--space-action-gap);align-items:center;min-width:calc(2 * var(--size-action-min) + var(--space-action-gap)); }
@container (max-width:78rem) {
  .publication-list,.publication-list tbody {display:block;min-width:0;width:100%;}
  .publication-list thead {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
  .publication-list .publication-row {display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:auto auto auto auto auto;border-block-end:1px solid var(--color-border-base);padding:.5rem 0;align-items:center;}
  .publication-row>td,.publication-row>th {display:block;min-width:0;max-width:none;border:0;padding:.25rem;overflow-wrap:anywhere;grid-column:2/-1;}
  .publication-row>td:first-child {grid-column:1;grid-row:1;}
  .publication-row>.publication-summary {grid-row:1;grid-column:2;}
  .publication-row>td:last-child {grid-column:3;grid-row:1;}
  .publication-actions {min-width:0;}
  .publication-row>.publication-kind {grid-column:2;grid-row:2;}
  .publication-row>.publication-path {grid-column:2/-1;grid-row:3;}
  .publication-row>.publication-effective-status {grid-column:3;grid-row:4;}
  .publication-row>.publication-own {grid-column:2;grid-row:4;}
  .publication-row>.publication-date {grid-row:5;grid-column:2/-1;}
}
@container (max-width:35rem){
  .publication-list .publication-row {grid-template-columns:auto minmax(0,1fr);}
  .publication-row>.publication-summary {grid-column:2;}
  .publication-row>td:last-child {grid-column:2;grid-row:2;}
  .publication-row>.publication-kind {grid-row:3;}
  .publication-row>.publication-path {grid-row:4;}
  .publication-row>.publication-own {grid-row:5;}
  .publication-row>.publication-effective-status {grid-column:2;grid-row:6;}
  .publication-row>.publication-date {grid-column:1/-1;grid-row:7;}
}
</style>
