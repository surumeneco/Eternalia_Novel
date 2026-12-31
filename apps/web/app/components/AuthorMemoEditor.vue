<script setup lang="ts">
import TagPicker from '~/components/TagPicker.vue';
import { localizeApiError, localizeMutationError } from '~/utils/api-error-localization';
import { unresolvedTagLabel } from '~/utils/unresolved-tag-label';
const props = defineProps<{seriesId: string; seriesTitle?: string | null}>();
const { t, language } = useUiLocale();
const scopedRoot = computed(() => '/admin/series/' + encodeURIComponent(props.seriesId));
const memoApi = computed(() => '/api' + scopedRoot.value + '/memos');
const tagApi = computed(() => '/api' + scopedRoot.value + '/masters/tags');
const breadcrumbs = computed(() => [
  {label:t('home'),to:'/'},{label:t('adminHome'),to:'/admin'},
    {label:t('studioKindSeries'),to:'/admin/series'},
    ...(auth.value?.authenticated && !authPending.value && props.seriesTitle != null
      ? [{label:props.seriesTitle,to:scopedRoot.value}] : []),
  {label:t('studioMemos')},
]);
const { confirm: showConfirmation, current: dialog, resolve: resolveDialog } = useAppDialog();
interface Memo {
  id: string;
  seriesId: string;
  title: string;
  body: string;
  tags: string[];
  revision: number;
  createdAt: string;
  updatedAt: string;
}
interface AuthState { configured: boolean; authenticated: boolean }
const { data: auth, pending: authPending, refresh: refreshAuth } = await useFetch<AuthState>('/api/auth/me');
const { data: menuAuth } = useNuxtData<AuthState>('eternalia-author-menu-auth');
const router = useRouter();
const editorPath = useRoute().path;
const canReview = computed(() => !!auth.value?.authenticated && !!menuAuth.value?.authenticated &&
  router.currentRoute.value.path === editorPath);
const memos = ref<Memo[]>([]);
// Keep the SSR add action unavailable until the first read can no longer reset a new memo.
const loading = ref(true);
const loadedOnce = ref(false);
const loadFailed = ref(false);
const busy = ref(false);
const selectedId = ref<string | null>(null);
const newMemo = ref(false);
const search = ref('');
const title = ref('');
const body = ref('');
interface TagEntry { seriesId?: string; id: string; group: string | null; name: string; order: number; }
const tagCatalog = ref<TagEntry[]>([]);
const tagIds = ref<string[]>([]);
const tagPickerGeneration = ref(0);
const tagLoadError = ref(false);
const tagLoading = ref(false);
const tagLoaded = ref(false);
let tagRequestGeneration = 0;
const tagSearchIncomplete = computed(() => Boolean(search.value.trim()) && (!tagLoaded.value || tagLoadError.value || tagLoading.value));
const catalogNames = computed(() => new Map(tagCatalog.value.map(tag => [tag.id,tag.name])));
function memoTagName(id: string, index: number) {
  return catalogNames.value.get(id) ??
    unresolvedTagLabel(index, language.value, tagLoading.value, tagLoadError.value);
}
const localized = (ja: string, en: string) => language.value === 'en' ? en : ja;
const reloadLabel = computed(() => localized('メモを再読込', 'Reload notes'));
async function refreshTagCatalog() {
  const api = tagApi.value;
  const id = props.seriesId;
  const generation = ++tagRequestGeneration;
  tagLoading.value = true;
  try {
    const catalog = await $fetch<TagEntry[]>(api);
    if (api !== tagApi.value || generation !== tagRequestGeneration) return;
    if (catalog.some(tag => tag.seriesId !== id)) { tagLoadError.value = true; return; }
    tagCatalog.value = catalog;
    tagLoaded.value = true;
    tagLoadError.value = false;
  } catch { if (api === tagApi.value && generation === tagRequestGeneration) tagLoadError.value = true; }
  finally { if (api === tagApi.value && generation === tagRequestGeneration) tagLoading.value = false; }
}
const errorText = ref('');
const statusText = ref('');
const conflict = ref(false);
const recoveredBase = ref<number | null>(null);
const needsComparison = computed(() => conflict.value || recoveredBase.value !== null);
const titleField = ref<HTMLInputElement | null>(null);
const searchField = ref<HTMLInputElement | null>(null);
const selected = computed(() => memos.value.find(memo => memo.id === selectedId.value) ?? null);
const dirty = computed(() =>
  (newMemo.value || selected.value !== null) && (
    title.value !== (newMemo.value ? '' : selected.value?.title ?? '') ||
    body.value !== (newMemo.value ? '' : selected.value?.body ?? '') ||
    tagIds.value.join('\u0000') !== (newMemo.value ? '' : (selected.value?.tags ?? []).join('\u0000'))
  ),
);
const confirmRecovery=useRecoveryConfirmation();
const recovery=useAuthorRecovery(()=>dirty.value ? {id:selectedId.value,base:recoveredBase.value??selected.value?.revision,title:title.value,body:body.value,tags:tagIds.value}:null, async draft=>{
  const target = memos.value.find(m=>m.id===draft.id);
  if(draft.id && !target)throw new Error('Missing memo');
  if(target && !await confirmRecovery(draft.base,target.revision))return false;
  // Restoring old input does not authorize replacing a newer saved note.
  recoveredBase.value = target && target.revision !== draft.base ? draft.base ?? 0 : null;
  conflict.value=false;errorText.value='';statusText.value='';
  newMemo.value=!draft.id; selectedId.value=draft.id;
  title.value=draft.title;body.value=draft.body;tagIds.value=draft.tags;tagPickerGeneration.value++;
});
const visibleMemos = computed(() => memos.value.filter(memo =>
  !search.value.trim() || [memo.title,memo.body,...memo.tags.map(id => catalogNames.value.get(id) ?? '')]
    .some(value => value.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())),
));
async function confirmDiscard() {
  if(!dirty.value)return true;
  if(!await showConfirmation(t('memoDiscardConfirm'), [selected.value?.title || title.value || t('memoNew')], 'discard'))return false;
  recovery.clearCurrent();return true;
}
function applySelected() {
  conflict.value = false;
  recoveredBase.value = null;
  title.value = newMemo.value ? '' : selected.value?.title ?? '';
  body.value = newMemo.value ? '' : selected.value?.body ?? '';
  tagIds.value = newMemo.value ? [] : [...(selected.value?.tags ?? [])];
  tagPickerGeneration.value++;
}
async function cancelEdit() {
  if (busy.value || loading.value || !await confirmDiscard()) return;
  newMemo.value = false;
  applySelected();
  errorText.value = '';
  statusText.value = '';
  await nextTick();
  (titleField.value ?? searchField.value)?.focus();
}
async function selectMemo(id: string) {
  if (busy.value) return;
  if (id === selectedId.value && !newMemo.value) return;
  if (!await confirmDiscard()) return;
  newMemo.value = false;
  selectedId.value = id;
  applySelected();
  errorText.value = '';
  statusText.value = '';
}
async function startNew() {
  if (busy.value || !await confirmDiscard()) return;
  newMemo.value = true;
  selectedId.value = null;
  applySelected();
  errorText.value = '';
  statusText.value = '';
}
async function load(): Promise<boolean> {
  if (!auth.value?.authenticated) return false;
  loading.value = true;
  loadFailed.value = false;
  try {
    const [records] = await Promise.all([
      $fetch<Memo[]>(memoApi.value), refreshTagCatalog(),
    ]);
    memos.value = records;
    loadedOnce.value = true;
    if (selectedId.value && !memos.value.some(memo => memo.id === selectedId.value)) {
      selectedId.value = null;
    }
    applySelected();
    return true;
  } catch {
    loadFailed.value = true;
    return false;
  } finally { loading.value = false; }
}
function tags(): string[] { return [...tagIds.value]; }
async function save(reviewedRevision?: number) {
  if (busy.value || loading.value || !canReview.value) return;
  if (!title.value.trim()) { errorText.value = t('studioCreateTitleRequired'); return; }
  if (recoveredBase.value !== null && reviewedRevision === undefined) {
    await reviewLatest();
    return;
  }
  busy.value = true;
  conflict.value = false;
  errorText.value = '';
  statusText.value = '';
  try {
    const content = { title:title.value,body:body.value,tags:tags() };
    const result = newMemo.value
      ? await $fetch<Memo>(memoApi.value, { method:'POST',body:content })
      : await $fetch<Memo>(memoApi.value + '/' + encodeURIComponent(selectedId.value ?? ''), {
        method:'PATCH',
        body:{...content,expectedRevision:reviewedRevision ?? selected.value?.revision},
      });
    // The successful mutation returns the committed row and its revision.
    // A second collection read is not required to acknowledge this save.
    memos.value = [result, ...memos.value.filter(memo => memo.id !== result.id)]
      .sort((a,b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
    newMemo.value = false;
    recoveredBase.value = null;
    selectedId.value = result.id;
    // Apply server-normalized values only to the generation actually sent.
    if (title.value === content.title) title.value = result.title;
    if (body.value === content.body) body.value = result.body;
    if (tagIds.value.length === content.tags.length && tagIds.value.every((id,i) => id === content.tags[i])) {
      tagIds.value = [...result.tags];
    }
    statusText.value = t('memoSaved');
  } catch (error: unknown) {
    conflict.value = !!selected.value && (error as {status?:number})?.status === 409;
    errorText.value = conflict.value
      ? localized('別の編集でメモ「'+selected.value?.title+'」が更新されたため、保存できませんでした。',
          'Could not save note “'+selected.value?.title+'”. Another edit has changed this item.')
      : localizeMutationError(error, language.value, t, t('memoSaveFailed'), t('memoSaveResultUnknown'));
  } finally { busy.value = false; }
}
function comparisonText(label:string, note:Pick<Memo,'title'|'body'|'tags'>) {
  return [label, note.title, localized('タグ','Tags') + ' - ' +
    (note.tags.map(memoTagName).join(' ') || localized('なし','None')), note.body].join('\n');
}
let comparisonId: number | undefined;
let comparisonRequest: AbortController | undefined;
function dismissComparison() {
  comparisonRequest?.abort();
  if (comparisonId !== undefined && dialog.value?.id === comparisonId) resolveDialog(false);
}
watch([canReview, selectedId, () => props.seriesId], dismissComparison, { flush:'sync' });
onBeforeUnmount(dismissComparison);
const activeDialogId = () => dialog.value?.id;
async function reviewLatest() {
  const target = selected.value;
  if (!target || !needsComparison.value || !canReview.value || busy.value || loading.value || dialog.value) return;
  const controller = new AbortController();
  comparisonRequest = controller;
  const active = () => !controller.signal.aborted && canReview.value && selected.value === target &&
    target.seriesId === props.seriesId;
  busy.value = true;
  let reviewedRevision: number | undefined;
  try {
    const remote = await $fetch<Memo>(memoApi.value + '/' + encodeURIComponent(target.id), { signal:controller.signal });
    if (!active()) return;
    if (remote.id !== target.id || remote.seriesId !== props.seriesId || !Number.isSafeInteger(remote.revision)) {
      throw new Error('Invalid memo');
    }
    if (remote.tags.length || tagIds.value.length) await refreshTagCatalog();
    if (!active() || dialog.value) return;
    const local = {title:title.value, body:body.value, tags:tags()};
    const complete = !!local.title.trim() && [...remote.tags,...local.tags].every(id =>
      !tagLoadError.value && catalogNames.value.has(id));
    const answer = showConfirmation(complete
      ? localized('最新の下書きを手元の入力で上書きしますか？','Overwrite the latest draft with your input?')
      : localized('メモ名とタグを確認してください。','Check the note title and tags before saving.'),
      [comparisonText(localized('最新の下書き','Latest draft'), remote),
        comparisonText(localized('手元の入力','Your input'), local)], {
        cancel:localized('入力を保持して戻る','Keep my input and go back'),
        accept:complete ? t('dialogOverwrite') : localized('入力欄へ移動','Go to form'), danger:complete,
      });
    comparisonId = activeDialogId();
    if (!await answer || !active()) return;
    if (complete) reviewedRevision = remote.revision;
    else titleField.value?.focus();
  } catch (error: unknown) {
    if (active()) errorText.value = localizeApiError(error, language.value, t,
      localized('最新の下書きを確認できませんでした。入力を保持しています。','Could not check the latest draft. Your input is retained.'));
  } finally {
    comparisonId = undefined;
    comparisonRequest = undefined;
    busy.value = false;
  }
  // Only the revision displayed in the dialog is authorized for this write.
  if (reviewedRevision !== undefined && active()) await save(reviewedRevision);
}
async function removeMemo() {
  const target=selected.value;
  if (!target || newMemo.value || busy.value || loading.value) return;
  const details=dirty.value?[localized('未保存の入力も破棄します。','Unsaved input will also be discarded.')]:[];
  if (!await showConfirmation(localized(`メモ「${target.title}」を削除しますか？`,`Delete note "${target.title}"?`) + ' ' + t('studioDeleteEffect'),details, 'delete')) return;
  if (busy.value || loading.value || selected.value?.id !== target.id) return;
  busy.value=true;conflict.value=false;errorText.value='';statusText.value='';
  try {
    await $fetch(memoApi.value+'/'+encodeURIComponent(target.id),{method:'DELETE',body:{expectedRevision:target.revision}});
    memos.value=memos.value.filter(memo=>memo.id!==target.id);
    selectedId.value=null;newMemo.value=false;applySelected();
    statusText.value=localized('メモを削除しました。','Note deleted.');
  } catch(error:unknown) {
    errorText.value=localizeMutationError(error,language.value,t,localized('メモを削除できませんでした。','Could not delete the note.'),t('apiMutationResultUnknown'));
  } finally {busy.value=false;}
}
async function reload() {
  if (busy.value || loading.value || !await confirmDiscard() || busy.value || loading.value) return;
  if (await load()) { errorText.value = ''; statusText.value = ''; }
}
function beforeUnload(event: BeforeUnloadEvent) {
  if (!dirty.value) return;
  event.preventDefault();
  event.returnValue = '';
}
onBeforeRouteLeave(() => !busy.value && confirmDiscard());
onBeforeRouteUpdate((to,from) => to.path===from.path ? true : !busy.value && confirmDiscard());
onMounted(async () => {
  await refreshAuth();
  window.addEventListener('beforeunload',beforeUnload);
  if (!auth.value?.authenticated) { loading.value = false; return; }
  if (await load()) await recovery.start('memos:'+props.seriesId);
});
onBeforeUnmount(() => window.removeEventListener('beforeunload',beforeUnload));
</script>

<template>
  <div>
    <TopicPath :items="breadcrumbs" />
    <ReaderPanel>
      <PageTitle :title="t('studioMemos')" />
      <p v-if="auth?.authenticated" class="note">{{ localized('このシリーズの作者専用メモ（非公開）','Private author notes for this series') }}</p>
      <p v-if="authPending" role="status">{{ t('memoAuthChecking') }}</p>
      <div v-else-if="!auth?.authenticated" role="alert">
        <p>{{ t('memoLoginRequired') }}</p>
        <a v-if="auth?.configured" href="/api/auth/discord">{{ t('studioDiscordLogin') }}</a>
      </div>
      <template v-else>
        <p v-if="loadFailed" class="error-text" role="alert">{{ t(loadedOnce?'memoRefreshFailed':'memoLoadError') }}</p>
        <AuthorRecoveryNotice :recovery="recovery" :disabled="busy || loading" />
        <p v-if="errorText" class="error-text" role="alert">{{ errorText }}</p>
        <p v-if="recoveredBase !== null && !errorText" role="status">
          {{ localized('復元した入力より新しい下書きがあります。保存前に内容を確認してください。','A newer draft exists. Review it before saving the restored input.') }}
        </p>
        <ActionButton v-if="needsComparison" :disabled="!canReview || busy || loading" @click="reviewLatest">
          {{ localized('最新の下書きを確認','Review latest draft') }}
        </ActionButton>
        <p v-if="statusText" class="status-success" role="status">{{ statusText }}</p>
        <div class="memo-grid">
          <aside class="memo-sidebar">
            <div class="memo-actions heading-actions">
              <h2>{{ localized('メモ一覧','Note list') }}</h2>
              <ActionButton variant="solid" icon :disabled="busy || loading" @click="startNew"
                :aria-label="t('memoNew')" :title="t('memoNew')"><i class="bi bi-plus-square" aria-hidden="true" /></ActionButton>
            </div>
            <label><i class="bi bi-search" aria-hidden="true" />{{ t('memoSearch') }}
              <input ref="searchField" v-model="search" type="search" :placeholder="t('memoSearchPlaceholder')" />
            </label>
            <ReadingSkeleton v-if="loading" :label="t('loading')" />
            <ul v-else class="memo-list">
              <li v-for="memo in visibleMemos" :key="memo.id">
                <ActionButton :disabled="busy || loading" :aria-pressed="selectedId === memo.id && !newMemo" @click="selectMemo(memo.id)">
                  {{ memo.title }}
                  <span class="note memo-meta">
                    <i class="bi bi-clock" aria-hidden="true" /><span class="visually-hidden">{{ localized('更新日','Updated') }}</span>
                    <time :datetime="memo.updatedAt">{{ new Date(memo.updatedAt).toLocaleDateString(language==='en'?'en-US':'ja-JP') }}</time>
                  </span>
                  <span v-if="memo.tags.length" class="note memo-meta"><i class="bi bi-tag" aria-hidden="true" /><span class="visually-hidden">{{ localized('タグ','Tags') }}</span>{{ memo.tags.map(memoTagName).join(' ') }}</span>
                </ActionButton>
              </li>
            </ul>
            <div v-if="tagLoadError" role="alert" class="error-text"><p>{{ t('gridTagLoadError') }}</p><ActionButton variant="solid" :disabled="tagLoading" @click="refreshTagCatalog">{{ t('retry') }}</ActionButton></div>
            <p v-if="tagSearchIncomplete" role="status" class="note">{{ localized('タグ名による検索結果は未確認です。','Tag-name search results are not yet confirmed.') }}</p>
            <template v-if="loadedOnce && !loading && !loadFailed && !visibleMemos.length">
              <p v-if="!memos.length" class="note" role="status">{{ localized('メモはまだありません。','There are no notes yet.') }}</p>
              <template v-else-if="!tagSearchIncomplete">
                <p class="note" role="status">{{ localized('条件に一致するメモはありません。','No notes match your search.') }}</p>
                <ActionButton @click="search = ''; searchField?.focus()">{{ localized('条件を解除','Clear search') }}</ActionButton>
              </template>
            </template>
          </aside>
          <section class="memo-editor">
            <div class="heading-actions">
              <h2>{{ newMemo ? t('memoNew') : selected?.title || t('memoEdit') }}</h2>
              <ActionButton icon :disabled="loading || busy" @click="reload"
                :aria-label="reloadLabel" :title="reloadLabel"><i class="bi bi-arrow-clockwise" aria-hidden="true" /></ActionButton>
              <ActionButton v-if="selected && !newMemo" tone="danger" icon
                :disabled="busy || loading" :aria-label="selected.title+' - '+localized('メモを削除','Delete note')"
                :title="localized('メモを削除','Delete note')" @click="removeMemo"><i class="bi bi-trash3" aria-hidden="true" /></ActionButton>
            </div>
            <form v-if="newMemo || selected" @submit.prevent="save()">
              <label>{{ localized('メモ名','Note title') }} <input ref="titleField" v-model="title" data-field="title" required /></label>
              <TagPicker purpose="memo" v-model="tagIds" class="memo-tag-selector" :catalog="tagCatalog" :series-id="seriesId"
                :reset-key="tagPickerGeneration" :load-error="tagLoadError" :loading="tagLoading" :refresh-catalog="refreshTagCatalog" />
              <label>{{ t('memoBody') }} <textarea v-model="body" data-field="body" rows="14" /></label>
              <div class="memo-actions">
                <ActionButton :disabled="busy || loading" @click="cancelEdit">{{ t('dialogCancel') }}</ActionButton>
                <ActionButton type="submit" variant="solid" :disabled="!canReview || busy || loading">{{ t('memoSave') }}</ActionButton>
              </div>
            </form>
            <p v-else>{{ t('memoChoose') }}</p>
          </section>
        </div>
      </template>
    </ReaderPanel>
  </div>
</template>

<style scoped>
.memo-grid { display:grid;grid-template-columns:minmax(200px,290px) minmax(0,1fr);gap:1rem;margin-top:1rem; }
.memo-sidebar,.memo-editor { min-width:0;padding:.5rem;background:var(--color-background-soft);border:1px solid var(--color-border-base);border-radius:var(--radius-panel); }
.memo-actions { display:flex;flex-wrap:wrap;gap:var(--space-action-gap); }
.memo-list { list-style:none;padding:0;max-height:70vh;overflow:auto; }
.memo-list button { width:100%;text-align:left;display:grid;justify-content:stretch;padding:.5rem;overflow-wrap:anywhere; }
.memo-list button[aria-pressed="true"] { background:var(--color-background-selected); }
.memo-list .note { display:block;font-size:var(--font-size-xs); }
label { display:block;margin-block:var(--space-field-group-gap); }
textarea { min-height:10rem;resize:vertical; }
.memo-tag-selector{margin-block:1rem;}
@media (max-width:800px) { .memo-grid { grid-template-columns:minmax(0,1fr); } }
.memo-list button[aria-pressed=true] .note { color:var(--color-text-selected-note); }
.memo-editor .memo-actions { justify-content:flex-end; }
.memo-meta .bi,.bi-search {margin-inline-end:var(--space-action-gap);}
</style>
