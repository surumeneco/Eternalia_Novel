<script setup lang="ts">
import { localizeApiError } from '~/utils/api-error-localization';
import MasterRowResult, { type MasterResult } from './MasterRowResult.vue';

type MasterType = 'tags' | 'classifications';
interface MasterRow {
  id: string; group?: string | null; kind?: string; name: string;
  value?: string; order: number; revision: number;
}
const props = defineProps<{ type: MasterType; seriesId?: string; purpose?:'tip'|'memo' }>();
const { t, language } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
defineExpose({ confirmLeaving });
const { data: auth, refresh: refreshAuth } = await useFetch<{authenticated:boolean}>('/api/auth/me');
const rows = ref<MasterRow[]>([]);
const baseline = reactive<Record<string, MasterRow>>({});
const latest = reactive<Record<string, MasterRow>>({});
const results = shallowReactive(new Map<string, MasterResult>());
const loading = ref(true);
const writing = (id: string) => results.get(id) === 'saving' || results.get(id) === 'deleting';
const pending = computed(() => loading.value || [...results.keys()].some(writing));
function clearResult(id: string) {
  if (!writing(id)) results.delete(id);
}
function dirty(row: MasterRow): boolean {
  const saved = baseline[row.id];
  return !!saved && ((row.group ?? '') !== (saved.group ?? '') || row.kind !== saved.kind ||
    row.name !== saved.name || row.value !== saved.value || row.order !== saved.order);
}
function conflicted(row: MasterRow): boolean {
  return !!baseline[row.id] && (!latest[row.id] || baseline[row.id]!.revision !== latest[row.id]!.revision);
}
function reconcile(incoming: MasterRow[]) {
  if(props.purpose)incoming=incoming.filter(r=>r.group===props.purpose);
  const existing = new Map(rows.value.map(row => [row.id, row]));
  const ids = new Set(incoming.map(row => row.id));
  const next = incoming.map(item => {
    latest[item.id] = {...item};
    const row = existing.get(item.id);
    if (row && (dirty(row) || writing(row.id))) return row;
    if (row && item.revision !== row.revision) clearResult(item.id);
    baseline[item.id] = {...item};
    return {...item};
  });
  for (const row of rows.value) {
    if (ids.has(row.id)) continue;
    delete latest[row.id];
    if (dirty(row) || writing(row.id)) next.push(row);
    else {
      delete baseline[row.id];
      clearResult(row.id);
      expanded.delete(row.id);
    }
  }
  rows.value = next;
}
async function discard(row: MasterRow) {
  if (loading.value || writing(row.id) || !await showConfirmation(wording('この行の未保存入力を破棄しますか？','Discard unsaved edits in this row?'), [targetName(row)], 'discard')) return;
  clearResult(row.id);
  const saved = latest[row.id];
  if (saved) {
    baseline[row.id] = {...saved};
    Object.assign(row, saved);
  } else {
    rows.value = rows.value.filter(item => item.id !== row.id);
    delete baseline[row.id];
  }
}
const expanded=reactive(new Set<string>());
const creating = ref(false);
const createButton = ref<{focus: (options?: FocusOptions) => void} | null>(null);
const createName = ref<HTMLInputElement | null>(null);
async function focusNew() {
  creating.value = true;
  await nextTick();
  createName.value?.focus();
}
async function cancelNew() {
  if (writing('new')) return;
  if (newRowDirty.value && !await showConfirmation(
    wording('新規項目の未保存入力を破棄しますか？','Discard the new entry?'),
    [newRow.name || title.value], 'discard')) return;
  Object.assign(newRow, newRowBaseline.value);
  clearResult('new');
  creating.value = false;
  await nextTick();
  createButton.value?.focus();
}
function toggle(row:MasterRow) {
  if(expanded.has(row.id))expanded.delete(row.id);
  else expanded.add(row.id);
}
function purposeName(group?:string|null) {
  return group==='tip'?wording('設定','Settings'):group==='memo'?wording('メモ','Memos'):wording('未設定','Unassigned');
}
function targetName(row:MasterRow,action?:string) {
  const saved=baseline[row.id]??row;
  const identity=[isTag.value?purposeName(saved.group):saved.kind,saved.name].join(' - ');
  return action ? identity+' - '+action : identity;
}
function cancelName(row:MasterRow) {
  return dirty(row)||conflicted(row)?wording('未保存入力を破棄','Discard unsaved edits'):t('dialogCancel');
}
const newRow = reactive({ group:props.purpose as string||'', kind:'', name:'', value:'', order:0 });
const newRowBaseline = ref({ ...newRow });
const newRowDirty = computed(() => Object.keys(newRow).some(key => {
  const field = key as keyof typeof newRow;
  return newRow[field] !== newRowBaseline.value[field];
}));
const dirtyRows = computed(() => rows.value.filter(dirty));
const hasUnsavedChanges = computed(() => dirtyRows.value.length > 0 || newRowDirty.value);

const errorText = ref('');
const statusText = ref('');
const isTag = computed(() => props.type === 'tags');
const title = computed(() => t(isTag.value ? 'tagMaster' : 'classificationMaster'));
const wording = (ja: string, en: string) => language.value === 'en' ? en : ja;
const api = computed(()=>isTag.value
  ?(props.seriesId?'/api/admin/series/'+encodeURIComponent(props.seriesId)+'/masters/tags':null)
  :'/api/admin/masters/classifications');
const recovery=useAuthorRecovery(()=>hasUnsavedChanges.value?{
  fresh:{...newRow},changes:dirtyRows.value.map(row=>({row,base:baseline[row.id]!}))
}:null, draft=>{
  for(const field of Object.keys(newRow) as (keyof typeof newRow)[])Object.assign(newRow,{[field]:draft.fresh[field]});
  creating.value = newRowDirty.value;
  for(const {row,base} of draft.changes){
    if(row.id!==base.id || !Object.hasOwn(latest,row.id))continue;
    const found=rows.value.find(item=>item.id===row.id);
    if(found && (!props.purpose||row.group===props.purpose)){baseline[row.id]=base;Object.assign(found,row);expanded.add(row.id);}
  }
});
async function confirmLeaving(): Promise<boolean> {
  if (pending.value) return false;
  if (!hasUnsavedChanges.value) return true;
  const details = dirtyRows.value.map(row => {
    const saved = baseline[row.id];
    const owner = isTag.value ? purposeName(saved?.group) : saved?.kind ?? '';
    return [owner, saved?.name ?? row.name].filter(Boolean).join(' - ');
  });
  if (newRowDirty.value) details.push(wording('新規項目','New entry') + ': ' + newRow.name);
  const leave=await showConfirmation(
    wording(title.value + 'の未保存の変更を破棄しますか？', 'Discard unsaved changes to ' + title.value + '?'),
    details, { danger:true, cancel: wording('編集を続ける','Keep editing'), accept: wording('変更を破棄して移動','Discard and leave') },
  );
  if(leave)recovery.leave();
  return leave;
}
onBeforeRouteLeave(confirmLeaving);
onBeforeRouteUpdate((to, from) => to.path === from.path ? true : confirmLeaving());
function beforeUnload(event: BeforeUnloadEvent) {
  if (!hasUnsavedChanges.value && !pending.value) return;
  event.preventDefault();
  event.returnValue = '';
}
onMounted(() => window.addEventListener('beforeunload', beforeUnload));
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload));
// Concurrent row writes may complete out of order. Only reconcile the most recent read.
let readGeneration = 0;
async function load(manual = true): Promise<boolean> {
  if (!auth.value?.authenticated || !api.value) return false;
  const generation = ++readGeneration;
  if (manual) loading.value = true;
  errorText.value = '';
  try {
    const items = await $fetch<MasterRow[]>(api.value);
    if (generation !== readGeneration) return false;
    reconcile(items);
    return true;
  } catch (error: unknown) {
    if (generation === readGeneration) errorText.value = localizeApiError(error, language.value, t, t('studioLibraryLoadError'));
    return false;
  } finally { if (manual) loading.value = false; }
}
async function rejectRow(id: string, error: unknown) {
  const failure = error as {status?: number; data?: {code?: string}};
  // Keep the original target through a conflict read, including a failed
  // deletion where there may be no unsaved fields to retain the row.
  if (failure.status === 409 && !failure.data?.code) await load(false);
  results.set(id, {error});
}
async function create() {
  if (loading.value || writing('new') || !api.value || !creating.value) return;
  results.set('new', 'saving');
  statusText.value = '';
  const sent = {...newRow};
  try {
    const created = await $fetch<MasterRow>(api.value, {method:'POST',body:sent});
    if (!baseline[created.id]) {
      baseline[created.id] = {...created};
      latest[created.id] = {...created};
      rows.value.push(created);
    }
    results.set(created.id, 'saving');
    newRowBaseline.value = { ...sent, name: '', value: '', order: 0 };
    if (newRow.name === sent.name && newRow.value === sent.value && newRow.order === sent.order &&
        newRow.group === sent.group && newRow.kind === sent.kind) {
      Object.assign(newRow, newRowBaseline.value);
      creating.value = false;
    }
    await load(false);
    results.delete('new');
    results.set(created.id, 'created');
    if (!creating.value && document.activeElement === document.body) {
      await nextTick();
      createButton.value?.focus({preventScroll:true});
    }
  } catch (error: unknown) {
    results.set('new', {error});
  }
}
async function save(row: MasterRow) {
  if (loading.value || writing(row.id) || !api.value || conflicted(row)) return;
  if(isTag.value && !baseline[row.id]?.group){
    const purpose=purposeName(row.group);
    if(!await showConfirmation(wording('元のタグを「'+purpose+'」用にしますか？','Keep the original tag for '+purpose+'?'),
      [row.name,wording('両方で使用中なら、もう一方には同名のタグを作り、その用途の関連だけを移します。','If both use it, create a separate tag with the same name and transfer only the other references.')],
      {accept:wording('用途を設定','Assign purpose'),cancel:t('dialogCancel')}))return;
  }
  results.set(row.id, 'saving');
  statusText.value = '';
  const sent = {...row};
  try {
    const saved = await $fetch<MasterRow>(api.value + '/' + encodeURIComponent(row.id), {
      method:'PATCH',body:{ ...sent, expectedRevision:sent.revision },
    });
    // The response acknowledges only this submitted generation. Preserve later typing.
    const working = {...saved,
      group:row.group !== sent.group ? row.group : saved.group,
      kind:row.kind !== sent.kind ? row.kind : saved.kind,
      name:row.name !== sent.name ? row.name : saved.name,
      value:row.value !== sent.value ? row.value : saved.value,
      order:row.order !== sent.order ? row.order : saved.order,
    };
    baseline[row.id] = {...saved};
    latest[row.id] = {...saved};
    Object.assign(row, working);
    await load(false);
    results.set(row.id, 'saved');
  } catch (error: unknown) {
    await rejectRow(row.id, error);
  }
}
async function remove(row: MasterRow) {
  if (loading.value || writing(row.id) || !api.value || conflicted(row)) return;
  const saved = latest[row.id];
  if (!saved) return;
  const details = [isTag.value
    ? wording('用途：','Purpose: ') + purposeName(saved.group)
    : wording('種別：','Kind: ') + (saved.kind ?? '')];
  if (!isTag.value) details.push(wording('値：','Value: ') + (saved.value ?? ''));
  if (dirty(row)) details.push(wording('この行の未保存入力も失われます。','Unsaved changes to this row will also be discarded.'));
  const message = isTag.value
    ? wording('タグ「' + saved.name + '」を削除しますか？', 'Delete tag "' + saved.name + '"?')
    : wording('区分「' + saved.name + '」を削除しますか？', 'Delete division "' + saved.name + '"?');
  if (!await showConfirmation(message + ' ' + t('studioDeleteEffect'), details, 'delete')) return;
  if (loading.value || writing(row.id) || !api.value || conflicted(row) || latest[row.id]?.revision !== saved.revision) return;
  results.set(row.id, 'deleting');
  statusText.value = '';
  try {
    await $fetch(api.value + '/' + encodeURIComponent(row.id), {
      method:'DELETE',body:{expectedRevision:saved.revision},
    });
    rows.value = rows.value.filter(item => item.id !== row.id);
    delete baseline[row.id]; delete latest[row.id];
    expanded.delete(row.id);
    statusText.value = wording('削除しました。','Deleted.');
    await load(false);
    results.delete(row.id);
  } catch (error: unknown) {
    await rejectRow(row.id, error);
  }
}
onMounted(async () => {
  await refreshAuth();
  if (!auth.value?.authenticated || !api.value) { loading.value = false; return; }
  if (await load()) await recovery.start('masters:'+api.value+':'+(props.purpose??'all'));
});
</script>

<template>
  <ReaderPanel>
    <PageTitle :title="title">
      <template #tools>
        <ActionButton v-if="auth?.authenticated && api" icon
          :aria-label="t('studioReload')" :title="t('studioReload')" :disabled="pending" @click="load()">
          <i class="bi bi-arrow-clockwise" aria-hidden="true" />
        </ActionButton>
      </template>
      <template #actions>
        <ActionButton v-if="auth?.authenticated && api" variant="solid" icon
          ref="createButton" :disabled="loading || creating || writing('new')" :aria-expanded="creating"
          :aria-label="title+' '+wording('新規入力','New entry')" @click="focusNew"><i class="bi bi-plus-square" aria-hidden="true" /></ActionButton>
      </template>
    </PageTitle>
    <p v-if="!auth?.authenticated" role="alert">{{ t('studioLoginRequired') }}</p>
    <p v-else-if="!api" role="alert">{{ t('apiErrorNotFound') }}</p>
    <template v-else>
      <p v-if="isTag && purpose" class="note">{{ purposeName(purpose) }}</p>
      <p v-else-if="isTag" class="note">{{ wording('未設定のタグは既存の関連を保ちます。新たに選択するには用途を設定してください。','Unassigned tags keep their references. Assign a purpose to make them selectable.') }}</p>
      <p v-else class="note">{{ wording('共通マスタはシリーズを横断する選択肢です。作品・資料の所属や公開状態は変更しません。',
        'This catalog supplies options across series; it does not change content ownership or publication.') }}</p>
      <AuthorRecoveryNotice :recovery="recovery" :disabled="pending" />
      <p v-if="errorText" role="alert" class="error-text">{{ errorText }}</p>
      <p v-if="statusText" class="status-success" role="status">{{ statusText }}</p>
      <div class="master-table-wrap management-table-scroll" tabindex="0" role="region" :aria-label="title">
        <table class="master-table management-table">
          <thead><tr>
            <th scope="col">{{ isTag ? wording('用途','Purpose') : wording('種別','Kind') }}</th>
            <th scope="col">{{ wording('名称','Name') }}</th>
            <th v-if="!isTag" scope="col">{{ wording('値','Value') }}</th>
            <th scope="col">{{ wording('表示順','Order') }}</th>
            <th scope="col">{{ wording('操作','Actions') }}</th>
          </tr></thead>
          <tbody>
            <tr v-if="creating" class="expanded master-new" @input="clearResult('new')">
              <td><label v-if="isTag" class="master-field"><span class="master-field-name">{{ wording('用途','Purpose') }}</span><select v-model="newRow.group" :disabled="!!purpose" required :aria-label="wording('新規タグ用途','New tag purpose')">
                    <option value="" disabled>{{ wording('用途を選択','Choose purpose') }}</option>
                    <option v-for="use in ['tip','memo']" :key="use" :value="use">{{ purposeName(use) }}</option>
                  </select></label>
                  <label v-else class="master-field"><span class="master-field-name">{{ wording('種別','Kind') }}</span><input v-model="newRow.kind" :aria-label="wording('新規区分種別','New division kind')" required /></label></td>
              <td :data-label="wording('名称','Name')"><label class="master-field"><span class="master-field-name">{{ wording('名称','Name') }}</span><input ref="createName" v-model="newRow.name" :aria-label="wording('新規名称','New name')" required /></label></td>
              <td v-if="!isTag"><label class="master-field"><span class="master-field-name">{{ wording('値','Value') }}</span><input v-model="newRow.value" :aria-label="wording('新規区分値','New division value')" /></label></td>
              <td><label class="master-field"><span class="master-field-name">{{ wording('表示順','Order') }}</span><input v-model.number="newRow.order" type="number" min="0" step="1" :aria-label="wording('新規表示順','New order')" /></label></td>
              <td class="master-actions">
                <ActionButton :disabled="writing('new')" @click="cancelNew">{{ t('dialogCancel') }}</ActionButton>
                <ActionButton variant="solid" :disabled="loading || writing('new') || (isTag && !newRow.group) || !newRow.name.trim() || (!isTag && !newRow.kind.trim())" @click="create">{{ wording('保存','Save') }}</ActionButton>
                <MasterRowResult :result="results.get('new')" :dirty="newRowDirty" />
              </td>
            </tr>
            <tr v-for="row in rows" :key="row.id" :data-master="row.id" @input="clearResult(row.id)" :class="{expanded:expanded.has(row.id)}">
              <td :colspan="expanded.has(row.id)?1:2">
                <button type="button" class="master-toggle" :aria-expanded="expanded.has(row.id)" @click="toggle(row)">
                  <i :class="expanded.has(row.id)?'bi bi-chevron-up':'bi bi-chevron-down'" aria-hidden="true" />
                  <small>{{ isTag?purposeName((baseline[row.id]??row).group):(baseline[row.id]??row).kind }}</small>
                  <span class="compact-master-name">{{ baseline[row.id]?.name || row.name }}</span>
                </button>
                <template v-if="expanded.has(row.id)">
                  <label v-if="isTag" class="master-field"><span class="master-field-name">{{ wording('用途','Purpose') }}</span><select v-model="row.group" :disabled="!!purpose || results.get(row.id)==='deleting'" :aria-label="wording('タグ用途','Tag purpose')">
                    <option :value="null" disabled>{{ purposeName(null) }}</option>
                    <option v-for="use in ['tip','memo']" :key="use" :value="use">{{ purposeName(use) }}</option>
                  </select></label>
                  <label v-else class="master-field"><span class="master-field-name">{{ wording('種別','Kind') }}</span><input v-model="row.kind" :disabled="results.get(row.id)==='deleting'" :aria-label="wording('区分種別','Division kind')" /></label>
                </template>
              </td>
              <td v-if="expanded.has(row.id)" :data-label="wording('名称','Name')"><label class="master-field"><span class="master-field-name">{{ wording('名称','Name') }}</span><input v-model="row.name" :disabled="results.get(row.id)==='deleting'" :aria-label="wording('名称','Name')" /></label>
              </td>
              <td v-if="!isTag"><label v-if="expanded.has(row.id)" class="master-field"><span class="master-field-name">{{ wording('値','Value') }}</span><input v-model="row.value" :disabled="results.get(row.id)==='deleting'" :aria-label="wording('値','Value')" /></label><span v-else>{{ row.value }}</span></td>
              <td><label v-if="expanded.has(row.id)" class="master-field"><span class="master-field-name">{{ wording('表示順','Order') }}</span><input v-model.number="row.order" :disabled="results.get(row.id)==='deleting'" type="number" min="0" step="1" :aria-label="wording('表示順','Order')" /></label><span v-else>{{ row.order }}</span></td>
              <td class="master-actions">
                <ActionButton v-if="expanded.has(row.id)" :disabled="loading || writing(row.id)"
                  :tone="dirty(row)||conflicted(row) ? 'danger' : undefined" :aria-label="targetName(row,cancelName(row))"
                  @click="dirty(row)||conflicted(row)?discard(row):toggle(row)">{{ cancelName(row) }}</ActionButton>
                <ActionButton tone="danger" icon :disabled="loading || writing(row.id) || conflicted(row)"
                  :aria-label="targetName(row,wording('削除','Delete'))" @click="remove(row)"><i class="bi bi-trash3" aria-hidden="true" /></ActionButton>
                <ActionButton v-if="expanded.has(row.id)" variant="solid"
                  :disabled="loading || writing(row.id) || conflicted(row) || (isTag && !row.group)" :aria-label="targetName(row,wording('保存','Save'))" @click="save(row)">{{ wording('保存','Save') }}</ActionButton>
                <MasterRowResult :result="results.get(row.id)" :dirty="dirty(row)" :conflict="conflicted(row)" :target="targetName(row)" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!rows.length && !creating && !pending && !errorText" class="note">{{ t('studioEmpty') }}</p>
    </template>
  </ReaderPanel>
</template>
<style scoped>
.master-field { display:block; margin:0; min-width:0; font-weight:normal; }
.master-field-name { display:none; }
.master-table input,.master-table select { min-width:0; width:100%; }
.compact-master-name {flex:1;min-width:0;text-align:start;overflow-wrap:anywhere;}
.master-toggle small {min-width:0;overflow-wrap:anywhere;}
.master-toggle { display:flex; justify-content:space-between; align-items:center; gap:var(--space-action-gap); padding:.4rem; min-height:44px; width:100%; color:inherit; background:transparent; border:0; text-align:left; overflow-wrap:anywhere; cursor:pointer; }
.master-actions { text-align:right; }

.master-actions button { margin:.15rem; }
@container(max-width:48rem) {
  .master-table,tbody { display:block; }
  thead { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
  tr { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; border-bottom:1px solid var(--color-border-base); padding:.5rem 0; }
  .master-table td { border:0; padding:.2rem 0; }
  tr:has(.master-actions > :is(div, p)) { grid-template-columns:minmax(0,1fr); }
  .expanded td { grid-column:1/-1; }
  .compact-master-name {order:0;}
  .master-toggle small {order:1;}
  tr[data-master]:not(.expanded) td:not(:first-child,:last-child) { display:none; }
  .expanded .master-actions { text-align:right; }
  .master-field-name { display:block; font-size:var(--font-size-s); color:var(--color-text-note); }
}
</style>
