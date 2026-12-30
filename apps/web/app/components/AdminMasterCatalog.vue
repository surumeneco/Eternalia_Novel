<script setup lang="ts">
import { localizeApiError, localizeMutationError } from '~/utils/api-error-localization';

type MasterType = 'tags' | 'classifications';
interface MasterRow {
  id: string; group?: string | null; kind?: string; name: string;
  value?: string; order: number; revision: number;
}
const props = defineProps<{ type: MasterType; seriesId?: string }>();
const { t, language } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
defineExpose({ confirmLeaving });
const { data: auth, refresh: refreshAuth } = await useFetch<{authenticated:boolean}>('/api/auth/me');
const rows = ref<MasterRow[]>([]);
const baseline = reactive<Record<string, MasterRow>>({});
const latest = reactive<Record<string, MasterRow>>({});
const removingId = ref<string | null>(null);
function dirty(row: MasterRow): boolean {
  const saved = baseline[row.id];
  return !!saved && ((row.group ?? '') !== (saved.group ?? '') || row.kind !== saved.kind ||
    row.name !== saved.name || row.value !== saved.value || row.order !== saved.order);
}
function conflicted(row: MasterRow): boolean {
  return !!baseline[row.id] && (!latest[row.id] || baseline[row.id]!.revision !== latest[row.id]!.revision);
}
function reconcile(incoming: MasterRow[]) {
  const existing = new Map(rows.value.map(row => [row.id, row]));
  const ids = new Set(incoming.map(row => row.id));
  const next = incoming.map(item => {
    latest[item.id] = {...item};
    const row = existing.get(item.id);
    if (row && dirty(row)) return row;
    baseline[item.id] = {...item};
    return {...item};
  });
  for (const row of rows.value) {
    if (ids.has(row.id)) continue;
    delete latest[row.id];
    if (dirty(row)) next.push(row);
    else delete baseline[row.id];
  }
  rows.value = next;
}
async function discard(row: MasterRow) {
  if (pending.value || !await showConfirmation(wording('この行の未保存入力を破棄しますか？','Discard unsaved edits in this row?'), [row.name], 'discard')) return;
  const saved = latest[row.id];
  if (saved) {
    baseline[row.id] = {...saved};
    Object.assign(row, saved);
  } else {
    rows.value = rows.value.filter(item => item.id !== row.id);
    delete baseline[row.id];
  }
}
const newRow = reactive({ group:'', kind:'', name:'', value:'', order:0 });
const newRowBaseline = ref({ ...newRow });
const newRowDirty = computed(() => Object.keys(newRow).some(key => {
  const field = key as keyof typeof newRow;
  return newRow[field] !== newRowBaseline.value[field];
}));
const dirtyRows = computed(() => rows.value.filter(dirty));
const hasUnsavedChanges = computed(() => dirtyRows.value.length > 0 || newRowDirty.value);
const pending = ref(false);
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
  for(const {row,base} of draft.changes){
    if(row.id!==base.id || !Object.hasOwn(latest,row.id))continue;
    const found=rows.value.find(item=>item.id===row.id);
    if(found){baseline[row.id]=base;Object.assign(found,row);}
  }
});
async function confirmLeaving(): Promise<boolean> {
  if (pending.value) return false;
  if (!hasUnsavedChanges.value) return true;
  const details = dirtyRows.value.map(row => {
    const saved = baseline[row.id];
    const owner = saved?.group ?? saved?.kind ?? '';
    return [owner, saved?.name ?? row.name].filter(Boolean).join(' / ');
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
async function load(): Promise<boolean> {
  if (!auth.value?.authenticated || !api.value) return false;
  pending.value = true;
  errorText.value = '';
  try {
    reconcile(await $fetch<MasterRow[]>(api.value));
    return true;
  } catch (error: unknown) {
    errorText.value = localizeApiError(error, language.value, t, t('studioLibraryLoadError'));
    return false;
  } finally { pending.value = false; }
}
async function create() {
  if (pending.value || !api.value) return;
  pending.value = true;
  errorText.value = ''; statusText.value = '';
  const sent = {...newRow};
  try {
    await $fetch(api.value, {method:'POST',body:sent});
    newRowBaseline.value = { ...sent, name: '', value: '', order: 0 };
    if (newRow.name === sent.name && newRow.value === sent.value && newRow.order === sent.order &&
        newRow.group === sent.group && newRow.kind === sent.kind) {
      newRow.name = ''; newRow.value = ''; newRow.order = 0;
    }
    if (await load()) statusText.value = wording('項目を追加しました。','Entry created.');
  } catch (error: unknown) {
    errorText.value = localizeMutationError(error, language.value, t, t('studioSaveError'), t('apiMutationResultUnknown'));
  } finally { pending.value = false; }
}
async function save(row: MasterRow) {
  if (pending.value || !api.value || conflicted(row)) return;
  pending.value = true;
  errorText.value = ''; statusText.value = '';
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
    if (await load()) statusText.value = wording('更新しました。','Updated.');
  } catch (error: unknown) {
    errorText.value = localizeMutationError(error, language.value, t, t('studioSaveError'), t('apiMutationResultUnknown'));
  } finally { pending.value = false; }
}
async function remove(row: MasterRow) {
  if (pending.value || !api.value || conflicted(row)) return;
  const saved = latest[row.id];
  if (!saved) return;
  const details = [isTag.value
    ? wording('グループ：','Group: ') + (saved.group ?? wording('なし','None'))
    : wording('種別：','Kind: ') + (saved.kind ?? '')];
  if (!isTag.value) details.push(wording('値：','Value: ') + (saved.value ?? ''));
  if (dirty(row)) details.push(wording('この行の未保存入力も失われます。','Unsaved changes to this row will also be discarded.'));
  const message = isTag.value
    ? wording('タグ「' + saved.name + '」を削除しますか？使用中のタグは削除できません。', 'Delete tag "' + saved.name + '"? Tags in use cannot be deleted.')
    : wording('区分「' + saved.name + '」を削除しますか？', 'Delete division "' + saved.name + '"?');
  if (!await showConfirmation(message, details, 'delete')) return;
  if (pending.value || !api.value || conflicted(row) || latest[row.id]?.revision !== saved.revision) return;
  pending.value = true;
  removingId.value = row.id;
  errorText.value = ''; statusText.value = '';
  try {
    await $fetch(api.value + '/' + encodeURIComponent(row.id), {
      method:'DELETE',body:{expectedRevision:saved.revision},
    });
    rows.value = rows.value.filter(item => item.id !== row.id);
    delete baseline[row.id]; delete latest[row.id];
    if (await load()) statusText.value = wording('削除しました。','Deleted.');
  } catch (error: unknown) {
    errorText.value = localizeMutationError(error, language.value, t, t('studioSaveError'), t('apiMutationResultUnknown'));
  } finally { pending.value = false; removingId.value = null; }
}
onMounted(async () => { await refreshAuth(); if (auth.value?.authenticated && await load())await recovery.start('masters:'+api.value); });
</script>

<template>
  <ReaderPanel>
    <PageTitle :title="title" />
    <p v-if="!auth?.authenticated" role="alert">{{ t('studioLoginRequired') }}</p>
    <p v-else-if="!api" role="alert">{{ t('apiErrorNotFound') }}</p>
    <template v-else>
      <p v-if="isTag" class="note">{{ wording('このシリーズで設定とメモが共用するタグです。','Tags shared by settings and notes in this series.') }}</p>
      <p v-else class="note">{{ wording('共通マスタはシリーズを横断する選択肢です。作品・資料の所属や公開状態は変更しません。',
        'This catalog supplies options across series; it does not change content ownership or publication.') }}</p>
      <AuthorRecoveryNotice :recovery="recovery" :disabled="pending" />
        <p v-if="errorText" role="alert" class="error-text">{{ errorText }}</p>
      <p v-if="statusText" class="status-success" role="status">{{ statusText }}</p>
      <button type="button" class="inline-action" :disabled="pending" @click="load">{{ t('studioReload') }}</button>
      <div class="master-table-wrap management-table-scroll" tabindex="0" role="region" :aria-label="title">
        <table class="master-table management-table">
          <thead><tr>
            <th scope="col">{{ isTag ? wording('グループ（任意）','Group (optional)') : wording('種別','Kind') }}</th>
            <th scope="col">{{ wording('名称','Name') }}</th>
            <th v-if="!isTag" scope="col">{{ wording('値','Value') }}</th>
            <th scope="col">{{ wording('表示順','Order') }}</th>
            <th scope="col">{{ wording('操作','Actions') }}</th>
          </tr></thead>
          <tbody>
            <tr>
              <td><input v-if="isTag" v-model="newRow.group" :aria-label="wording('新規タググループ','New tag group')" />
                  <input v-else v-model="newRow.kind" :aria-label="wording('新規区分種別','New division kind')" required /></td>
              <td><input v-model="newRow.name" :aria-label="wording('新規名称','New name')" required /></td>
              <td v-if="!isTag"><input v-model="newRow.value" :aria-label="wording('新規区分値','New division value')" /></td>
              <td><input v-model.number="newRow.order" type="number" min="0" step="1" :aria-label="wording('新規表示順','New order')" /></td>
              <td><button class="inline-action action-primary" type="button" :disabled="pending || !newRow.name.trim() || (!isTag && !newRow.kind.trim())" @click="create">{{ wording('追加','Add') }}</button></td>
            </tr>
            <tr v-for="row in rows" :key="row.id">
              <td><input v-if="isTag" v-model="row.group" :disabled="removingId === row.id" :aria-label="wording('タググループ','Tag group')" />
                  <input v-else v-model="row.kind" :disabled="removingId === row.id" :aria-label="wording('区分種別','Division kind')" /></td>
              <td><input v-model="row.name" :disabled="removingId === row.id" :aria-label="wording('名称','Name')" /></td>
              <td v-if="!isTag"><input v-model="row.value" :disabled="removingId === row.id" :aria-label="wording('値','Value')" /></td>
              <td><input v-model.number="row.order" :disabled="removingId === row.id" type="number" min="0" step="1" :aria-label="wording('表示順','Order')" /></td>
              <td class="master-actions">
                <button class="inline-action" type="button" :disabled="pending || conflicted(row)" @click="save(row)">{{ wording('保存','Save') }}</button>
                <button class="inline-action action-danger" type="button" :disabled="pending || conflicted(row)" @click="remove(row)"><i class="bi bi-trash3" aria-hidden="true" />{{ wording('削除','Delete') }}</button>
                <span v-if="conflicted(row)" role="alert">{{ wording('保存版が変更・削除されました。未保存入力を保持しています。','Saved version changed or was deleted. Unsaved edits retained.') }}</span>
                <span v-else-if="dirty(row)">{{ wording('未保存','Unsaved') }}</span>
                <button v-if="dirty(row) || conflicted(row)" class="inline-action" type="button" :disabled="pending" @click="discard(row)">{{ wording('未保存入力を破棄','Discard edits') }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!rows.length && !pending" class="note">{{ t('studioEmpty') }}</p>
    </template>
  </ReaderPanel>
</template>
<style scoped>
.master-table{min-width:36rem;}
.master-table input{min-width:5rem;}
.master-actions{min-width:12rem;}
.master-actions button{margin-block:.125rem;}
.master-actions button+button{margin-inline-start:var(--space-action-gap);}
.master-actions span{display:block;}
</style>
