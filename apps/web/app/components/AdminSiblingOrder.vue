<script setup lang="ts">
import type { AdminManagementNode } from '@eternalia/contracts';
import type { ReaderKind } from '~/types/reader';
import { adminGridPath, isManualOrderKind, manualOrderParentKind } from '~/utils/admin-node-route';
import { localizeMutationError } from '~/utils/api-error-localization';
const props=defineProps<{scope:{seriesId:string|null;parentId:string|null;kind:string}}>();
const { t, language } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();

interface AuthState { configured: boolean; authenticated: boolean }
const { data: auth, pending: authPending, refresh: refreshAuth } = await useFetch<AuthState>('/api/auth/me');
const nodes = ref<AdminManagementNode[]>([]);
const kind=computed(()=>isManualOrderKind(props.scope.kind)?props.scope.kind:null);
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
const byId = computed(() => new Map(nodes.value.map(n => [n.id,n])));
const series=computed(()=>props.scope.seriesId?byId.value.get(props.scope.seriesId):undefined);
const parent=computed(()=>props.scope.parentId?byId.value.get(props.scope.parentId):undefined);
function belongsToSeries(node: AdminManagementNode): boolean {
  const seen = new Set<string>();
  let current: AdminManagementNode | undefined = node;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    if (current.kind === 'series') return current.id === props.scope.seriesId;
    current = current.parentId ? byId.value.get(current.parentId) : undefined;
  }
  return false;
}
const scopeValid=computed(()=>{
  if(!kind.value)return false;
  if(kind.value==='series')return props.scope.seriesId===null&&props.scope.parentId===null;
  return series.value?.kind==='series'&&series.value.parentId===null&&!!parent.value&&
    parent.value.kind===manualOrderParentKind[kind.value]&&belongsToSeries(parent.value);
});
const backPath=computed(()=>scopeValid.value&&kind.value?adminGridPath(props.scope.seriesId,kind.value):'/admin/series');
const scopeDescription=computed(()=>{
  if(!kind.value)return '';
  const parentName=props.scope.parentId===null?t('orderAllSeries'):parent.value?.draft.title??'';
  return `${t('orderParentLabel')}: ${parentName} / ${t('orderKindLabel')}: ${kinds.value[kind.value]}`;
});
const breadcrumbs=computed(()=>{
  const items:{label:string;to?:string}[]=[{label:t('home'),to:'/'},{label:t('adminHome'),to:'/admin'},{label:t('studioKindSeries'),to:'/admin/series'}];
  if(series.value&&scopeValid.value&&kind.value){
    items.push({label:series.value.draft.title,to:'/admin/series/'+encodeURIComponent(series.value.id)},
      {label:kinds.value[kind.value],to:backPath.value});
  }
  return [...items,{label:t('studioReorder')}];
});
const siblings = computed(() => !scopeValid.value?[]:
  nodes.value.filter(node => node.parentId===props.scope.parentId&&node.kind===kind.value)
    .sort((a,b) => a.order - b.order || a.id.localeCompare(b.id)),
);
const ordered = computed(() => orderedIds.value.map(id => byId.value.get(id)).filter((item):item is AdminManagementNode => !!item));
const changed = computed(() => orderedIds.value.some((id,i) => id !== siblings.value[i]?.id));
const confirmRecovery=useRecoveryConfirmation();
const recovery=useAuthorRecovery(()=>changed.value ? {
  ids:orderedIds.value, revisions:Object.fromEntries(siblings.value.map(n=>[n.id,n.revision])),
}:null,async draft=>{
  const ids=new Set(draft.ids);
  if(draft.ids.length!==siblings.value.length || !siblings.value.every(n=>ids.has(n.id))){
    errorText.value=t('apiErrorConflict');return false;
  }
  const newer=siblings.value.find(node=>draft.revisions[node.id]!==node.revision);
  if(newer && !await confirmRecovery(draft.revisions[newer.id],newer.revision))return false;
  orderedIds.value=draft.ids;
});
function restore() { orderedIds.value = siblings.value.map(node => node.id); }
watch(siblings, restore, { immediate:true });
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
    const targetKind=kind.value;
    if (!targetKind || (targetKind==='series'
      ? props.scope.seriesId!==null||props.scope.parentId!==null
      : !props.scope.seriesId||!props.scope.parentId)) {
      nodes.value=[];
    } else {
      const query=new URLSearchParams({kind:targetKind});
      if (targetKind!=='series') {
        query.set('seriesId',props.scope.seriesId!);
        query.set('parentId',props.scope.parentId!);
      }
      nodes.value=await $fetch<AdminManagementNode[]>('/api/admin/order?'+query.toString());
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
  const targetKind=kind.value;
  if (!targetKind || !changed.value || busy.value || loading.value || !scopeValid.value || !auth.value?.authenticated) return;
  const parentId=props.scope.parentId;
  const changesPublicOrder=siblings.value.some(node=>node.published&&
    (node.published.parentId!==undefined?node.published.parentId:node.parentId)===parentId);
  const message=t(changesPublicOrder?'orderConfirmPublished':'orderConfirmPrivate');
  if (!await showConfirmation(message,[scopeDescription.value,...ordered.value.map((node,i)=>`${i+1}. ${node.draft.title}`)],{cancel:t('dialogCancel'),accept:t('orderApply')})) return;
  busy.value=true;
  errorText.value='';
  statusText.value='';
  try {
    await $fetch('/api/admin/order',{
      method:'POST',
      body:{
        parentId,
        kind:targetKind,
        orderedIds:[...orderedIds.value],
        expectedRevisions:Object.fromEntries(siblings.value.map(node=>[node.id,node.revision])),
      },
    });
    if (await load()) statusText.value=t('orderSaved');
    else errorText.value=t('orderReloadFailed');
  } catch (error:unknown) {
    errorText.value=localizeMutationError(error,language.value,t,t('orderSaveFailed'),t('apiMutationResultUnknown'));
  } finally {busy.value=false;}
}
async function confirmDiscard() {
  if(!changed.value)return true;
  if(!await showConfirmation(t('orderDiscard'), undefined, 'discard'))return false;
  recovery.clearCurrent();return true;
}
async function reload() {
  if (await confirmDiscard()) await load();
}
onBeforeRouteLeave(()=>busy.value?false:confirmDiscard());
onBeforeRouteUpdate(()=>busy.value?false:confirmDiscard());
function beforeUnload(event: BeforeUnloadEvent) {
  if (!changed.value) return;
  event.preventDefault();
  event.returnValue = '';
}
onMounted(async()=>{
  window.addEventListener('beforeunload', beforeUnload);
  await refreshAuth();
  if (auth.value?.authenticated && await load() && scopeValid.value)
    await recovery.start('order:'+kind.value+':'+(props.scope.parentId??'root'));
});
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload));
</script>

<template>
  <div>
    <TopicPath :items="breadcrumbs"/>
    <ReaderPanel>
      <PageTitle :title="t('studioReorder')" />
      <p class="note">{{ t('orderScopedDescription') }}</p>
      <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
      <div v-else-if="!auth?.configured" role="alert">{{ t('orderAuthNotConfigured') }}</div>
      <div v-else-if="!auth.authenticated" role="alert">
        <p>{{ t('orderLoginRequired') }}</p>
        <a href="/api/auth/discord">{{ t('studioDiscordLogin') }}</a>
      </div>
      <template v-else>
        <p v-if="loaded&&scopeValid" class="order-scope">{{ scopeDescription }}</p>
        <AuthorRecoveryNotice :recovery="recovery" :disabled="busy || loading" />
        <p v-if="errorText" class="error-text" role="alert">{{ errorText }}</p>
        <p v-if="statusText" class="status-success" role="status">{{ statusText }}</p>
        <div v-if="loaded&&!scopeValid"><p role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p><NuxtLink to="/admin/series">{{ t('orderBackToGrid') }}</NuxtLink></div>
        <p v-else-if="loading||(!loaded&&!errorText)" role="status">{{ t('orderLoading') }}</p>
        <template v-else-if="loaded&&scopeValid">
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
          <NuxtLink :to="backPath">{{ t('orderBackToGrid') }}</NuxtLink>
        </div>
        </template>
        <div v-else class="order-toolbar">
          <button v-if="errorText" type="button" class="inline-action" @click="reload">{{ t('orderReload') }}</button>
          <NuxtLink to="/admin/series">{{ t('orderBackToGrid') }}</NuxtLink>
        </div>
      </template>
    </ReaderPanel>
  </div>
</template>

<style scoped>
.order-list { list-style:decimal inside;padding:0; }
.order-list li { display:flex;gap:1rem;justify-content:space-between;align-items:center;padding:.65rem;border-bottom:1px solid var(--color-border-base); }
.order-list li > span { overflow-wrap:anywhere; }
.order-actions,.order-toolbar { display:flex;align-items:center;gap:.5rem;flex-wrap:wrap; }
.order-toolbar { margin-top:1.25rem; }
@media(max-width:600px){.order-list li{align-items:flex-start;flex-direction:column;}}
</style>
