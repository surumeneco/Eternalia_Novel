<script setup lang="ts">
import type { AuthorNode } from '~/types/author';
import type { ReaderKind } from '~/types/reader';
import { adminGridPath, isManualOrderKind, manualOrderParentKind } from '~/utils/admin-node-route';
const props=defineProps<{scope?:{seriesId:string|null;parentId:string|null;kind:string}}>();
const { t } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
const route = useRoute();

interface AuthState { configured: boolean; authenticated: boolean }
const { data: auth, pending: authPending, refresh: refreshAuth } = await useFetch<AuthState>('/api/auth/me');
const nodes = ref<AuthorNode[]>([]);
const selectedSeriesId = ref(props.scope?.seriesId??'');
const selectedParent = ref(props.scope?.parentId??'root');
const selectedKind = ref<ReaderKind>(props.scope&&isManualOrderKind(props.scope.kind)?props.scope.kind:'series');
const loaded=ref(false);
const orderedIds = ref<string[]>([]);
const loading = ref(false);
const busy = ref(false);
const errorText = ref('');
const statusText = ref('');
const kinds = computed<Record<ReaderKind, string>>(() => ({
  series:t('studioKindSeries'),volume:t('studioKindVolume'),part:t('studioKindPart'),chapter:t('chapter'),category:t('studioKindCategory'),
  tip:t('tip'),tipSection:t('tipSection'),language:t('studioKindLanguage'),word:t('word'),
  grammar:t('grammar'),periodization:t('studioKindPeriodization'),event:t('event'),
}));
const kindsByParent: Record<ReaderKind | 'root', ReaderKind[]> = {
  root:['series'],series:['volume','category','language','periodization'],
  volume:['part'],part:['chapter'],chapter:[],category:['tip'],tip:['tipSection'],
  tipSection:[],language:['word','grammar'],word:[],grammar:[],
  periodization:['event'],event:[],
};
const byId = computed(() => new Map(nodes.value.map(n => [n.id,n])));
const seriesList = computed(() => nodes.value.filter(n => n.kind === 'series' && n.parentId === null)
  .sort((a, b) => a.order - b.order || a.draft.title.localeCompare(b.draft.title, 'ja')));
function belongsToSelectedSeries(node: AuthorNode): boolean {
  if (!selectedSeriesId.value) return false;
  const seen = new Set<string>();
  let current: AuthorNode | undefined = node;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    if (current.kind === 'series') return current.id === selectedSeriesId.value;
    current = current.parentId ? byId.value.get(current.parentId) : undefined;
  }
  return false;
}
const parents = computed(() => selectedSeriesId.value
  ? nodes.value.filter(node => kindsByParent[node.kind].length && belongsToSelectedSeries(node))
      .map(node => ({ id: node.id, title: node.draft.title, kind: node.kind }))
  : [{ id: 'root', title: t('orderAllSeries'), kind: 'root' as const }]);
const chosenParent = computed(() => parents.value.find(parent => parent.id === selectedParent.value));
const choices = computed(() => kindsByParent[chosenParent.value?.kind ?? 'root']);
const scopeValid=computed(()=>{
  const scope=props.scope;
  if(!scope)return true;
  if(!isManualOrderKind(scope.kind))return false;
  if(scope.kind==='series')return scope.seriesId===null&&scope.parentId===null;
  const parent=scope.parentId?byId.value.get(scope.parentId):undefined;
  return !!scope.seriesId&&!!parent&&seriesList.value.some(node=>node.id===scope.seriesId)&&
    parent.kind===manualOrderParentKind[scope.kind]&&belongsToSelectedSeries(parent);
});
const backPath=computed(()=>!props.scope?'/studio':scopeValid.value?adminGridPath(props.scope.seriesId,selectedKind.value):'/admin/series');
const scopeDescription=computed(()=>`${t('orderParentLabel')}: ${chosenParent.value?.title??''} / ${t('orderKindLabel')}: ${kinds.value[selectedKind.value]}`);
const breadcrumbs=computed(()=>{
  const items:{label:string;to?:string}[]=[{label:t('home'),to:'/'}];
  if(!props.scope)return [...items,{label:t('studio'),to:'/studio'},{label:t('studioReorder')}];
  const series=seriesList.value.find(node=>node.id===props.scope?.seriesId);
  items.push({label:t('adminHome'),to:'/admin'},{label:t('studioKindSeries'),to:'/admin/series'});
  if(series&&scopeValid.value){
    items.push({label:series.draft.title,to:'/admin/series/'+encodeURIComponent(series.id)},
      {label:kinds.value[selectedKind.value],to:backPath.value});
  }
  return [...items,{label:t('studioReorder')}];
});
const siblings = computed(() => !scopeValid.value?[]:
  nodes.value.filter(node =>
    node.parentId === (selectedParent.value === 'root' ? null : selectedParent.value) &&
    node.kind === selectedKind.value)
    .sort((a,b) => a.order - b.order || a.id.localeCompare(b.id)),
);
const ordered = computed(() => orderedIds.value.map(id => byId.value.get(id)).filter((item):item is AuthorNode => !!item));
const changed = computed(() => orderedIds.value.some((id,i) => id !== siblings.value[i]?.id));
function restore() { orderedIds.value = siblings.value.map(node => node.id); }
watch([selectedParent,choices], () => {
  if (!props.scope&&!choices.value.includes(selectedKind.value)) selectedKind.value = choices.value[0] ?? 'series';
});
watch([selectedParent,selectedKind,siblings], restore, { immediate:true });
function move(index:number, delta:number) {
  const to=index+delta;
  if (to<0||to>=orderedIds.value.length) return;
  const copy=[...orderedIds.value];
  [copy[index],copy[to]]=[copy[to]!,copy[index]!];
  orderedIds.value=copy;
}
async function load(): Promise<boolean> {
  loading.value=true;
  errorText.value='';
  try {
    nodes.value=await $fetch<AuthorNode[]>('/api/admin/nodes');
    if (!props.scope) {
      if (!seriesList.value.some(series => series.id === selectedSeriesId.value)) selectedSeriesId.value = '';
      if (!parents.value.some(parent => parent.id === selectedParent.value)) selectedParent.value = selectedSeriesId.value || 'root';
    }
    loaded.value=true;
    restore();
    return true;
  } catch {
    errorText.value=t('orderLoadError');
    return false;
  } finally {loading.value=false;}
}
async function save() {
  if (!changed.value || busy.value || loading.value || !scopeValid.value || !auth.value?.authenticated) return;
  const parentId=selectedParent.value==='root'?null:selectedParent.value;
  const changesPublicOrder=siblings.value.some(node=>node.published&&
    (node.published.parentId!==undefined?node.published.parentId:node.parentId)===parentId);
  const message=t(props.scope?(changesPublicOrder?'orderConfirmPublished':'orderConfirmPrivate'):'orderConfirm');
  if (!await showConfirmation(message,props.scope?[scopeDescription.value,...ordered.value.map((node,i)=>`${i+1}. ${node.draft.title}`)]:undefined)) return;
  busy.value=true;
  errorText.value='';
  statusText.value='';
  try {
    await $fetch('/api/admin/order',{
      method:'POST',
      body:{
        parentId:selectedParent.value==='root'?null:selectedParent.value,
        kind:selectedKind.value,
        orderedIds:[...orderedIds.value],
        expectedRevisions:Object.fromEntries(siblings.value.map(node=>[node.id,node.revision])),
      },
    });
    if (await load()) statusText.value=t('orderSaved');
    else errorText.value=t('orderReloadFailed');
  } catch (error:unknown) {
    const response=error as {data?:{message?:string}};
    errorText.value=response.data?.message ?? t('orderSaveFailed');
  } finally {busy.value=false;}
}
async function confirmDiscard() {
  return !changed.value || await showConfirmation(t('orderDiscard'));
}
async function changeSeries(event: Event) {
  const select = event.target as HTMLSelectElement;
  if (!await confirmDiscard()) {
    select.value = selectedSeriesId.value;
    return;
  }
  selectedSeriesId.value = seriesList.value.some(node => node.id === select.value) ? select.value : '';
  selectedParent.value = selectedSeriesId.value || 'root';
  await navigateTo({ path: '/studio/order', query: selectedSeriesId.value ? { series: selectedSeriesId.value } : {} }, { replace: true });
}
async function changeParent(event: Event) {
  const select = event.target as HTMLSelectElement;
  if (!await confirmDiscard()) {
    select.value = selectedParent.value;
    return;
  }
  selectedParent.value = select.value;
}
async function changeKind(event: Event) {
  const select = event.target as HTMLSelectElement;
  if (!await confirmDiscard()) {
    select.value = selectedKind.value;
    return;
  }
  selectedKind.value = select.value as ReaderKind;
}
async function reload() {
  if (await confirmDiscard()) await load();
}
onBeforeRouteLeave(()=>busy.value?false:confirmDiscard());
onBeforeRouteUpdate(()=>props.scope?(busy.value?false:confirmDiscard()):true);
function beforeUnload(event: BeforeUnloadEvent) {
  if (!changed.value) return;
  event.preventDefault();
  event.returnValue = '';
}
onMounted(async()=>{
  window.addEventListener('beforeunload', beforeUnload);
  await refreshAuth();
  if (auth.value?.authenticated && await load() && !props.scope) {
    const requested = typeof route.query.series === 'string' ? route.query.series : '';
    if (seriesList.value.some(node => node.id === requested)) {
      selectedSeriesId.value = requested;
      selectedParent.value = requested;
    }
  }
});
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload));
</script>

<template>
  <div>
    <TopicPath :items="breadcrumbs"/>
    <ReaderPanel>
      <h1>{{ t('studioReorder') }}</h1>
      <p class="note">{{ t(scope?'orderScopedDescription':'orderDescription') }}</p>
      <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
      <div v-else-if="!auth?.configured" role="alert">{{ t('orderAuthNotConfigured') }}</div>
      <div v-else-if="!auth.authenticated" role="alert">
        <p>{{ t('orderLoginRequired') }}</p>
        <a href="/api/auth/discord">{{ t('studioDiscordLogin') }}</a>
      </div>
      <template v-else>
        <div v-if="!scope" class="order-filters">
          <label>{{ t('searchSelectSeries') }}
            <select :value="selectedSeriesId" :disabled="loading || busy" @change="changeSeries">
              <option value="">{{ t('orderAllSeries') }}</option>
              <option v-for="series in seriesList" :key="series.id" :value="series.id">{{ series.draft.title }}</option>
            </select>
          </label>
          <label>{{ t('orderParentLabel') }}
            <select :value="selectedParent" :disabled="loading||busy" @change="changeParent">
              <option v-for="parent in parents" :key="parent.id" :value="parent.id">{{ parent.title }}（{{ parent.kind==='root'?t('orderAll'):kinds[parent.kind] }}）</option>
            </select>
          </label>
          <label>{{ t('orderKindLabel') }}
            <select :value="selectedKind" :disabled="loading||busy" @change="changeKind">
              <option v-for="kind in choices" :key="kind" :value="kind">{{ kinds[kind] }}</option>
            </select>
          </label>
        </div>
        <p v-else-if="loaded&&scopeValid">{{ scopeDescription }}</p>
        <p v-if="errorText" class="error-text" role="alert">{{ errorText }}</p>
        <p v-if="statusText" role="status">{{ statusText }}</p>
        <div v-if="scope&&loaded&&!scopeValid"><p role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p><NuxtLink to="/admin/series">{{ t('orderBackToGrid') }}</NuxtLink></div>
        <p v-else-if="loading||(scope&&!loaded&&!errorText)" role="status">{{ t('orderLoading') }}</p>
        <template v-else-if="!scope||(loaded&&scopeValid)">
        <p v-if="!ordered.length">{{ t('orderEmpty') }}</p>
        <ol v-else class="order-list">
          <li v-for="(node,index) in ordered" :key="node.id">
            <span>{{ node.draft.title }}</span>
            <div class="order-actions">
              <button type="button" class="inline-action" :disabled="index===0||busy" :aria-label="node.draft.title + t('orderMoveUpSuffix')" @click="move(index,-1)">{{ t('orderUp') }}</button>
              <button type="button" class="inline-action" :disabled="index===ordered.length-1||busy" :aria-label="node.draft.title + t('orderMoveDownSuffix')" @click="move(index,1)">{{ t('orderDown') }}</button>
            </div>
          </li>
        </ol>
        <div class="order-toolbar">
          <button type="button" class="inline-action" :disabled="busy||loading||!changed" @click="restore">{{ t('orderUndo') }}</button>
          <button type="button" class="inline-action" :disabled="busy||loading" @click="reload">{{ t('orderReload') }}</button>
          <button type="button" class="inline-action action-primary order-save" :disabled="busy||loading||!changed" @click="save">{{ t('orderApply') }}</button>
          <NuxtLink :to="backPath">{{ t(scope?'orderBackToGrid':'orderBack') }}</NuxtLink>
        </div>
        </template>
        <div v-else-if="scope" class="order-toolbar">
          <button v-if="errorText" type="button" class="inline-action" @click="reload">{{ t('orderReload') }}</button>
          <NuxtLink to="/admin/series">{{ t('orderBackToGrid') }}</NuxtLink>
        </div>
      </template>
    </ReaderPanel>
  </div>
</template>

<style scoped>
.order-filters { display:flex;flex-wrap:wrap;gap:1rem;margin:1rem 0; }
.order-filters label { flex:1 1 12rem; }
.order-filters select { display:block;max-width:100%;width:100%;margin-top:.4rem;padding:.5rem;background:var(--color-background-input);color:var(--color-text-base);border:1px solid var(--color-border-base); }
.order-list { list-style:decimal inside;padding:0; }
.order-list li { display:flex;gap:1rem;justify-content:space-between;align-items:center;padding:.65rem;border-bottom:1px solid var(--color-border-base); }
.order-list li > span { overflow-wrap:anywhere; }
.order-actions,.order-toolbar { display:flex;align-items:center;gap:.5rem;flex-wrap:wrap; }
.order-toolbar { margin-top:1.25rem; }
@media(max-width:600px){.order-list li{align-items:flex-start;flex-direction:column;}}
</style>
