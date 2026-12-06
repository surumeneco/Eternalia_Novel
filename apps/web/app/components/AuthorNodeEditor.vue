<script setup lang="ts">
import { snapshotActionLabel, snapshotActionMessages, visibilityActionMessages, individualPublicationActions, publicationTargetParents } from '~/utils/publication-action';
import { useId } from 'vue';
import { parseJstLocalDateTime,formatJstLocalDateTime,formatJstDisplay } from '~/utils/jst-publication-time';
import { authorPublicationStatus, useAuthorPublicationClock } from '~/utils/author-publication-status';
import { wordClassInputPolicy } from '~/utils/word-class-input-policy';
import type { AuthorNode } from '~/types/author';
import { localizeApiError } from '~/utils/api-error-localization';
import { localizeSpellingWarning } from '~/utils/spelling-warning-localization';
const { t, language } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
const studioRoute = useRoute();
import type { ReaderKind } from '~/types/reader';
import { adminCreatePath, adminEditPath, adminGridPath, adminChapterPreviewPath } from '~/utils/admin-node-route';
import { useDuplicateWordHandoff, type DuplicateWordSource, type DuplicateWordHandoff, type DuplicateWordFailure } from '~/composables/useDuplicateWordHandoff';
import { canonicalCreateAdmission } from '~/utils/canonical-create-admission';
import TimelineYearEditor from '~/components/TimelineYearEditor.vue';
import TipLinksEditor from '~/components/TipLinksEditor.vue';
import CategoryPresetEditor from '~/components/CategoryPresetEditor.vue';
const props = defineProps<{
  canonicalTarget?: { seriesId:string; nodeId:string; kind:ReaderKind };
  canonicalCreate?: { seriesId:string|null; parentId:string|null; kind:string };
}>();
const duplicateHandoff = useDuplicateWordHandoff();
import { parsePresets, parseRelativeYear, parseLanguageWordClasses, parseWordMeanings, diagnoseWordSpelling, appendDuplicateWordMeaning, canSoftDeleteOwnState, pagesForChapter, joinChapterPages, type WordMeaning } from '@eternalia/contracts';
import { insertManuscriptMarkup, type ManuscriptInsertionKind } from '~/utils/manuscript-markup';
import { chapterRecoveryKey, chapterRecoveryMatches, chapterRecoveryPrefix, isAutosaveRevisionConflict, parseChapterRecovery, chapterPreviewHandoffKey, type ChapterRecovery, type ChapterPreviewHandoff } from '~/utils/chapter-autosave';

interface AuthState { configured: boolean; authenticated: boolean }
const { data: auth, pending: authPending, refresh: refreshAuth } =
  await useFetch<AuthState>('/api/auth/me');

const kinds = computed<Record<ReaderKind, string>>(() => ({
  series: t('studioKindSeries'), volume: t('studioKindVolume'), part: t('studioKindPart'), chapter: t('chapter'),
  category: t('studioKindCategory'), tip: t('tip'), tipSection: t('tipSection'),
  language: t('studioKindLanguage'), word: t('word'), grammar: t('grammar'),
  periodization: t('studioKindPeriodization'), event: t('event'),
}));
const children: Record<ReaderKind | 'root', ReaderKind[]> = {
  root: ['series'],
  series: ['volume', 'category', 'language', 'periodization'],
  volume: ['part'], part: ['chapter'], chapter: [],
  category: ['tip'], tip: ['tipSection'], tipSection: [],
  language: ['word', 'grammar'], word: [], grammar: [],
  periodization: ['event'], event: [],
};
const filters = computed(() => ({
  stories: { label: t('studioFilterStories'), kinds: ['volume','part','chapter'] as ReaderKind[] },
  tips: { label: t('studioFilterTips'), kinds: ['category','tip','tipSection'] as ReaderKind[] },
  dictionaries: { label: t('studioFilterDictionaries'), kinds: ['language','word','grammar'] as ReaderKind[] },
  timeline: { label: t('studioFilterTimeline'), kinds: ['periodization','event'] as ReaderKind[] },
}));
type Filter = keyof typeof filters.value;
const firstKindByArea: Record<Filter, ReaderKind> = {
  stories: 'volume', tips: 'category', dictionaries: 'language', timeline: 'periodization',
};

const nodes = ref<AuthorNode[]>([]);
const selectedId = ref<string | null>(null);
const selectedSeriesId = ref<string | null>(null);
const selected = computed(() => nodes.value.find(n => n.id === selectedId.value) ?? null);
const seriesList = computed(() => nodes.value.filter(n => n.kind === 'series' && n.parentId === null)
  .sort((a, b) => a.order - b.order || a.draft.title.localeCompare(b.draft.title, 'ja')));
const selectedSeries = computed(() => seriesList.value.find(n => n.id === selectedSeriesId.value) ?? null);
const moveCategoryTarget = ref('');
const movableCategories = computed(() => {
  const tip = selected.value;
  if (tip?.kind !== 'tip') return [];
  const origin = nodes.value.find(n => n.id === tip.parentId);
  if (origin?.kind !== 'category') return [];
  return nodes.value.filter(n => n.kind === 'category' && n.parentId === origin.parentId);
});
watch(() => selected.value?.parentId, parent => { moveCategoryTarget.value = parent ?? ''; }, { immediate: true });
const { authorityNow, setServerTime, isDisposed } = useAuthorPublicationClock(() => nodes.value);
const publicationStatus = computed(() => {
  if (!selected.value) return '';
  const state = authorPublicationStatus(selected.value, byId.value, authorityNow.value);
  return state.label === 'pubAncestorPrivate'
    ? t(state.label) + '：' + kinds.value[state.ancestor.kind] + ' ' + (state.ancestor.published?.value.title ?? state.ancestor.draft.title)
    : t(state.label);
});
// Publication settings belong to the individual editor, not exclusively to
// the batch publication page. They must not change the unsaved draft buffer.
const publicStartInput=ref('');
const publicStartField=ref<HTMLInputElement|null>(null);
const publicStartError=ref(false);
const publicStartErrorId=useId();
watch(() => [selected.value?.id,selected.value?.publicSince], () => {
  publicStartError.value=false;
  publicStartInput.value=selected.value?.publicSince===null||!selected.value
    ? '' : formatJstLocalDateTime(selected.value.publicSince)??'';
}, {immediate:true});


const filter = ref<Filter>('stories');
const busy = ref(false);
const errorText = ref('');
const statusText = ref('');
const form = reactive<{ title:string; body:string; details:Record<string,string> }>({
  title:'',body:'',details:{},
});
// Preserve optimistic concurrency when returning a buffer after a failed handoff.
const recoveredWordRevision = ref<number | null>(null);
const bodyTextarea = ref<HTMLTextAreaElement | null>(null);
const composingBody = ref(false);
const autosavingChapter = ref(false);
const autosaveStatus = ref<'idle'|'pending'|'saved'|'failed'|'conflict'>('idle');
const chapterRecovery = ref<ChapterRecovery | null>(null);
const chapterPreviewHandoff = useState<ChapterPreviewHandoff | null>(chapterPreviewHandoffKey, () => null);
const chapterPreviewPath = computed(() => props.canonicalTarget?.kind === 'chapter' && selected.value?.id === props.canonicalTarget.nodeId
  ? adminChapterPreviewPath(props.canonicalTarget.seriesId, selected.value.id) : null);
let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
let autosaveConflict = false;
function cancelAutosaveTimer() {
  if (autosaveTimer !== null) clearTimeout(autosaveTimer);
  autosaveTimer = null;
}
function recoveryFromTab(nodeId: string): ChapterRecovery | null {
  if (typeof sessionStorage === 'undefined') return null;
  try { return parseChapterRecovery(sessionStorage.getItem(chapterRecoveryKey(nodeId)), nodeId); }
  catch { return null; }
}
function clearChapterRecovery(nodeId: string) {
  if (typeof sessionStorage === 'undefined') return;
  try { sessionStorage.removeItem(chapterRecoveryKey(nodeId)); } catch { /* storage unavailable */ }
  if (chapterRecovery.value?.nodeId === nodeId) chapterRecovery.value = null;
}
function persistChapterRecovery() {
  const node = selected.value;
  if (typeof sessionStorage === 'undefined' || !auth.value?.authenticated || node?.kind !== 'chapter') return;
  if (!editorDirty.value) return;
  const previous = recoveryFromTab(node.id);
  const state: ChapterRecovery = {
    version: 1, nodeId: node.id,
    baseRevision: autosaveConflict && previous ? previous.baseRevision : node.revision,
    savedAt: Date.now(), title: form.title,
    pages: [...chapterPages.value], details: { ...form.details },
  };
  try { sessionStorage.setItem(chapterRecoveryKey(node.id), JSON.stringify(state)); }
  catch { /* Server autosave still runs if tab storage is unavailable. */ }
}
function showRecoveryIfPresent() {
  const node = selected.value;
  chapterRecovery.value = node?.kind === 'chapter' && auth.value?.authenticated
    ? recoveryFromTab(node.id) : null;
  if (node?.kind === 'chapter' && chapterRecovery.value &&
      chapterRecoveryMatches(chapterRecovery.value, {
        title: node.draft.title, pages: pagesForChapter(node.draft), details: node.draft.details ?? {},
      })) clearChapterRecovery(node.id);
  autosaveConflict = false;
  autosaveStatus.value = 'idle';
}
function restoreChapterRecovery() {
  const recovery = chapterRecovery.value;
  const node = selected.value;
  if (!recovery || !node || node.kind !== 'chapter' || node.id !== recovery.nodeId) return;
  form.title = recovery.title;
  form.details = { ...recovery.details };
  chapterPages.value = [...recovery.pages];
  selectedPage.value = 0;
  chapterRecovery.value = null;
  // Never silently overwrite a newer server draft with recovered tab data.
  if (recovery.baseRevision !== node.revision) {
    autosaveConflict = true;
    autosaveStatus.value = 'conflict';
  } else scheduleChapterAutosave();
}
function scheduleChapterAutosave(delayMs = 1500) {
  cancelAutosaveTimer();
  if (autosaveConflict || busy.value || autosavingChapter.value || composingBody.value ||
      !auth.value?.authenticated || selected.value?.kind !== 'chapter' || !editorDirty.value) return;
  if (!validateTitle(false)) { autosaveStatus.value = 'idle'; return; }
  autosaveStatus.value = 'pending';
  autosaveTimer = setTimeout(() => { autosaveTimer = null; void autosaveChapter(); }, delayMs);
}
async function autosaveChapter() {
  const node = selected.value;
  if (!node || node.kind !== 'chapter' || !editorDirty.value || autosavingChapter.value ||
      busy.value || composingBody.value || autosaveConflict || !auth.value?.authenticated) return;
  if (!validateTitle(false)) { autosaveStatus.value = 'idle'; return; }
  if (chapterPages.value.length > 1000 || chapterBodyLength.value > 100000) {
    autosaveStatus.value = 'failed';
    errorText.value = t('studioBodyTooLong');
    return;
  }
  const nodeId = node.id;
  const content = {
    title: form.title, body: joinChapterPages(chapterPages.value),
    pages: [...chapterPages.value], details: { ...form.details },
  };
  persistChapterRecovery();
  autosavingChapter.value = true;
  autosaveStatus.value = 'pending';
  let success = false;
  try {
    await $fetch('/api/admin/nodes/' + nodeId, {
      method: 'PATCH', body: { expectedRevision: node.revision, content },
    });
    // A successful PATCH without readback is not proof of the current revision.
    if (!await load()) throw new Error('post-save-readback-failed');
    success = true;
    if (selected.value?.id === nodeId && !editorDirty.value) {
      clearChapterRecovery(nodeId);
      autosaveStatus.value = 'saved';
    }
  } catch (error: unknown) {
    autosaveStatus.value = isAutosaveRevisionConflict(error) ? 'conflict' : 'failed';
    if (autosaveStatus.value === 'conflict') autosaveConflict = true;
    errorText.value = autosaveStatus.value === 'conflict'
      ? t('studioAutosaveConflict') : t('studioAutosaveFailure');
  } finally {
    autosavingChapter.value = false;
    if (success && selected.value?.id === nodeId && editorDirty.value) scheduleChapterAutosave();
  }
}
function retryChapterAutosave() {
  if (!autosaveConflict && autosaveStatus.value === 'failed') scheduleChapterAutosave(0);
}
function clearAllChapterRecoveries() {
  if (typeof sessionStorage === 'undefined') return;
  try {
    const keys = Object.keys(sessionStorage).filter(key => key.startsWith(chapterRecoveryPrefix));
    for (const key of keys) sessionStorage.removeItem(key);
  } catch { /* storage unavailable */ }
  chapterRecovery.value = null;
}

const chapterPages = ref<string[]>(['']);
const selectedPage = ref(0);
const selectedPageBody = computed<string>({
  get: () => chapterPages.value[selectedPage.value] ?? '',
  set: value => { chapterPages.value[selectedPage.value] = value; },
});
const chapterBodyLength = computed(() => joinChapterPages(chapterPages.value).length);
function jumpPage(index: number) {
  if (busy.value || composingBody.value || index < 0 || index >= chapterPages.value.length) return;
  selectedPage.value = index;
  nextTick(() => bodyTextarea.value?.focus());
}
function addPageAfter() {
  if (busy.value || composingBody.value || chapterPages.value.length >= 1000 ||
      chapterBodyLength.value + '[[page]]'.length > 100000) {
    errorText.value = t('studioBodyTooLong');
    return;
  }
  chapterPages.value.splice(selectedPage.value + 1, 0, '');
  selectedPage.value++;
  errorText.value = '';
  nextTick(() => bodyTextarea.value?.focus());
}
function reorderPage(delta: number) {
  if (busy.value || composingBody.value) return;
  const current = selectedPage.value, next = current + delta;
  if (next < 0 || next >= chapterPages.value.length) return;
  // Move complete page values, never recreate them from substrings or a marker.
  const [page] = chapterPages.value.splice(current, 1);
  chapterPages.value.splice(next, 0, page ?? '');
  selectedPage.value = next;
  nextTick(() => bodyTextarea.value?.focus());
}
function insertMarkup(kind: ManuscriptInsertionKind) {
  const el = bodyTextarea.value;
  if (!el || composingBody.value || busy.value) return;
  const start = el.selectionStart;
  const end = el.selectionEnd;
  const body = selectedPageBody.value;
  const result = insertManuscriptMarkup(body, start, end, kind);
  if (!result) {
    errorText.value = t('studioRubyInvalid');
    return;
  }
  if (chapterBodyLength.value - body.length + result.value.length > 100000) {
    errorText.value = t('studioBodyTooLong');
    return;
  }
  // A direct v-model assignment (and setRangeText) bypasses the browser's
  // native Undo history. insertText preserves a single undoable edit in
  // Chromium; retain a value fallback for browsers where it is unavailable.
  const replaceEnd = end;
  const insertedText = result.value.slice(start, result.value.length - (body.length - replaceEnd));
  el.focus();
  el.setSelectionRange(start, replaceEnd);
  let nativeInserted = false;
  try {
    nativeInserted = document.execCommand('insertText', false, insertedText);
  } catch { /* Unsupported editing command; use the model fallback below. */ }
  selectedPageBody.value = nativeInserted && el.value === result.value ? el.value : result.value;
  errorText.value = '';
  nextTick(() => {
    const current = bodyTextarea.value;
    if (!current) return;
    current.focus();
    current.setSelectionRange(result.selectionStart, result.selectionEnd);
  });
}
const categoryPresets = computed<string>({
  get: () => form.details.presets ?? '[]',
  set: value => { form.details.presets = value; },
});
const tipTags = computed<string>({
  get: () => form.details.tagIds ?? '[]',
  set: value => { form.details.tagIds = value; },
});
const tipRelatedTipIds = computed<string>({
  get: () => form.details.relatedTipIds ?? '[]',
  set: value => { form.details.relatedTipIds = value; },
});
const wordMeanings = computed<string>({
  get: () => form.details.meanings ?? '[]',
  set: value => { form.details.meanings = value; },
});
const languageCharacters = computed<string>({
  get: () => form.details.characters ?? '[]',
  set: value => { form.details.characters = value; },
});
const languageWordClasses = computed<string>({
  get: () => form.details.wordClasses ?? '[]',
  set: value => { form.details.wordClasses = value; },
});
const createOpen = ref(false);
const createParentId = ref<string | null>(null);
const createKind = ref<ReaderKind>('series');
const createTitle = ref('');
const titleField = ref<HTMLInputElement|null>(null);
const titleErrorId = useId();
const titleValidationRequested = ref(false);
const titleLabel = computed(() => t(createOpen.value ? 'studioTitleLabel' : 'studioNameHeading'));
const titleProblem = computed(() => {
  const value = createOpen.value ? createTitle.value : form.title;
  return !value.trim() ? 'required' : value.length > 150 ? 'tooLong' : null;
});
const titleError = computed(() => !titleValidationRequested.value || !titleProblem.value ? '' :
  t(titleProblem.value==='required'?'studioRequiredField':'studioTitleTooLong').replace('{field}',titleLabel.value));
function validateTitle(focus = true): boolean {
  if (!titleProblem.value) return true;
  titleValidationRequested.value = true;
  if (focus) {
    errorText.value = ''; statusText.value = '';
    titleField.value?.focus();
  }
  return false;
}
const timelineYearField = ref<{ focus: () => void }|null>(null);
function rejectTimelineYear() {
  errorText.value = ''; statusText.value = '';
  timelineYearField.value?.focus();
}
const createTimelineYear = ref('');
const createBody = ref('');
const createUsagePeriod = ref('');
function initialBodyLabel(kind:ReaderKind):'studioOverviewLabel'|'studioSynopsisLabel'|'studioGrammarExplanationLabel'|'studioBodyLabel'|null {
  switch(kind){
    case 'series': case 'volume': case 'language': return 'studioOverviewLabel';
    case 'part': return 'studioSynopsisLabel';
    case 'grammar': return 'studioGrammarExplanationLabel';
    case 'tip': case 'tipSection': case 'periodization': case 'event': return 'studioBodyLabel';
    default: return null;
  }
}
const createBodyLabel = computed(()=>initialBodyLabel(createKind.value));
const createCategoryPresets = ref('[]');
const createTipTags = ref('[]');
const createTipRelatedIds = ref('[]');
const createGeneration = ref(0);
function timelineYearKey(kind:ReaderKind):'year'|'relativeYears'|null {
  return kind==='periodization'?'relativeYears':kind==='event'?'year':null;
}
function invalidTimelineYear(raw:string|undefined):boolean {
  return !!raw?.trim() && parseRelativeYear(raw)===null;
}
const createWordIsPublic = ref(true);
const createWordPartOfSpeech = ref('');
const createWordDefinition = ref('');
const editorDirty = computed(() => {
  const draft = selected.value?.draft;
  if (!draft) return false;
  const currentDetails = form.details;
  const originalDetails = draft.details ?? {};
  const detailKeys = new Set([...Object.keys(currentDetails), ...Object.keys(originalDetails)]);
  const bodyDirty = selected.value?.kind === 'chapter'
    ? JSON.stringify(chapterPages.value) !== JSON.stringify(pagesForChapter(draft))
    : form.body !== draft.body;
  return form.title !== draft.title || bodyDirty ||
    [...detailKeys].some(key => (currentDetails[key] ?? '') !== (originalDetails[key] ?? ''));
});
const creationDirty = computed(() => createOpen.value &&
  (createTitle.value.trim().length > 0 ||
    (!!createBodyLabel.value && createBody.value.length > 0) ||
    (timelineYearKey(createKind.value)!==null && createTimelineYear.value.length>0) ||
    (createKind.value === 'category' && createCategoryPresets.value !== '[]') ||
    (createKind.value === 'language' && createUsagePeriod.value.length > 0) ||
    (createKind.value === 'tip' && (createTipTags.value !== '[]' || createTipRelatedIds.value !== '[]')) ||
    (createKind.value === 'word' &&
    (!createWordIsPublic.value || createWordPartOfSpeech.value.length > 0 || createWordDefinition.value.length > 0))));
const hasUnsavedChanges = computed(() => editorDirty.value || creationDirty.value);
async function confirmDiscard(): Promise<boolean> {
  return !hasUnsavedChanges.value || await showConfirmation(t('studioUnsavedDiscard'));
}
function restoreEditor() {
  titleValidationRequested.value = false;
  recoveredWordRevision.value = null;
  form.title = selected.value?.draft.title ?? '';
  form.body = selected.value?.draft.body ?? '';
  chapterPages.value = selected.value?.kind === 'chapter'
    ? pagesForChapter(selected.value.draft) : [''];
  selectedPage.value = 0;
  form.details = { ...(selected.value?.draft.details ?? {}) };
  showRecoveryIfPresent();
}
async function selectNode(nodeId: string) {
  if (busy.value || autosavingChapter.value) return;
  if (selectedId.value === nodeId && !createOpen.value) return;
  if (!await confirmDiscard()) return;
  if (selected.value?.kind === 'chapter') clearChapterRecovery(selected.value.id);
  cancelAutosaveTimer();
  createOpen.value = false;
  selectedId.value = nodeId;
  selectedSeriesId.value = owningSeriesId(nodeId);
  filter.value = areaForKind(byId.value.get(nodeId)?.kind ?? 'series');
  restoreEditor();
}
async function cancelCreate() {
  if (busy.value) return;
  if (creationDirty.value && !await showConfirmation(t('studioNewItemDiscard'))) return;
  createOpen.value = false;
  createTitle.value = '';
  createTimelineYear.value = '';
  createBody.value = '';
  createUsagePeriod.value = '';
  createWordPartOfSpeech.value = '';
  createWordDefinition.value = '';
  createCategoryPresets.value = '[]';
  createTipTags.value = '[]';
  createTipRelatedIds.value = '[]';
  if (props.canonicalCreate) {
    const { seriesId, parentId } = props.canonicalCreate;
    await navigateTo(createKind.value === 'tipSection' && seriesId && parentId
      ? adminEditPath(seriesId, 'tip', parentId) : adminGridPath(seriesId, createKind.value));
  }
}
function beforeUnload(event: BeforeUnloadEvent) {
  if (!hasUnsavedChanges.value) return;
  event.preventDefault();
  event.returnValue = '';
}
function handoffToChapterPreview(): boolean {
  const node = selected.value;
  const target = props.canonicalTarget;
  if (!target || node?.kind !== 'chapter' || node.id !== target.nodeId || !auth.value?.authenticated ||
      busy.value || autosavingChapter.value || composingBody.value) return false;
  cancelAutosaveTimer();
  if (editorDirty.value) persistChapterRecovery();
  chapterPreviewHandoff.value = {
    seriesId: target.seriesId, nodeId: node.id, page: selectedPage.value,
    input: editorDirty.value ? {
      title: form.title, pages: [...chapterPages.value], details: { ...form.details },
      baseRevision: autosaveConflict ? recoveryFromTab(node.id)?.baseRevision ?? node.revision : node.revision,
      conflicted: autosaveConflict,
    } : null,
  };
  return true;
}
function restoreChapterPreview(target: AuthorNode, seriesId: string) {
  const pending = chapterPreviewHandoff.value;
  if (!pending || pending.seriesId !== seriesId || pending.nodeId !== target.id) return;
  chapterPreviewHandoff.value = null;
  if (pending.input) {
    form.title = pending.input.title;
    chapterPages.value = [...pending.input.pages];
    form.details = { ...pending.input.details };
    chapterRecovery.value = null;
    autosaveConflict = pending.input.conflicted || pending.input.baseRevision !== target.revision;
    autosaveStatus.value = autosaveConflict ? 'conflict' : 'idle';
  }
  selectedPage.value = Math.min(pending.page, chapterPages.value.length - 1);
}
onBeforeRouteLeave(async (to, from) => {
  if (chapterPreviewPath.value && to.path === chapterPreviewPath.value) return handoffToChapterPreview();
  if (isHandoffNavigation(to.path, from.path)) return;
  if (!await confirmDiscard()) return false;
  cancelAutosaveTimer();
  if (selected.value?.kind === 'chapter') clearChapterRecovery(selected.value.id);
});
// A reused route record can change the canonical target without a leave
// event. Query-only changes do not affect the canonical editor identity.
onBeforeRouteUpdate(async (to, from) => {
  if (isHandoffNavigation(to.path, from.path)) return;
  if (props.canonicalTarget || props.canonicalCreate ? to.path === from.path : from.path !== '/studio' || to.fullPath === from.fullPath) return;
  if (!await confirmDiscard()) return false;
  cancelAutosaveTimer();
  if (selected.value?.kind === 'chapter') clearChapterRecovery(selected.value.id);
  createOpen.value = false;
  createTitle.value = '';
  createTimelineYear.value = '';
  createBody.value = '';
  createUsagePeriod.value = '';
  restoreEditor();
});
onBeforeUnmount(() => {
  cancelAutosaveTimer();
  window.removeEventListener('beforeunload', beforeUnload);
  window.removeEventListener('online', retryChapterAutosave);
});

const creationChoices = computed(() =>
  children[createParentId.value ? nodes.value.find(n => n.id === createParentId.value)?.kind || 'root' : 'root']
);

const byId = computed(() => new Map(nodes.value.map(node => [node.id,node])));
const createSettingParent = computed(() => createParentId.value ? byId.value.get(createParentId.value) : undefined);
// The canonical route already determines the series and kind. Only display
// domain-specific ancestors needed to identify the item; the series belongs
// to the surrounding page context. Existing section/event fields own theirs.
function contextParents(kind: ReaderKind, parentId: string | null): AuthorNode[] {
  const parent = parentId ? byId.value.get(parentId) : undefined;
  if (!parent) return [];
  if (kind === 'chapter' && parent.kind === 'part') {
    const volume = parent.parentId ? byId.value.get(parent.parentId) : undefined;
    return volume?.kind === 'volume' ? [volume, parent] : [parent];
  }
  if ((kind === 'part' && parent.kind === 'volume') ||
      (kind === 'tip' && parent.kind === 'category') ||
      ((kind === 'word' || kind === 'grammar') && parent.kind === 'language')) return [parent];
  return [];
}
const createContextParents = computed(() => props.canonicalCreate && createKind.value !== 'tip'
  ? contextParents(createKind.value, createParentId.value) : []);
const editContextParents = computed(() => props.canonicalTarget && selected.value
  ? contextParents(selected.value.kind, selected.value.parentId) : []);

// The API remains the authority for the templates copied at creation time.
// This is a read-only preview of the loaded category draft, not child writes.
const createTipPresets = computed(() => {
  if (createSettingParent.value?.kind !== 'category') return null;
  try { return parsePresets(createSettingParent.value.draft.details.presets ?? '[]'); }
  catch { return null; }
});
const currentTipSections = computed(() => selected.value?.kind === 'tip'
  ? nodes.value.filter(node => node.kind === 'tipSection' && node.parentId === selected.value?.id)
      .sort((a,b) => a.order-b.order)
  : []);
const currentLanguageGrammar = computed(() => selected.value?.kind === 'language'
  ? nodes.value.filter(node => node.kind === 'grammar' && node.parentId === selected.value?.id)
      .sort((a,b) => a.order-b.order)
  : []);
const tipSectionParent = computed(() => {
  const node = selected.value?.kind === 'tipSection' && selected.value.parentId
    ? byId.value.get(selected.value.parentId) : undefined;
  return node?.kind === 'tip' ? node : undefined;
});
function timelineParent(parentId:string|null|undefined){
  const parent=parentId?byId.value.get(parentId):undefined;
  return parent?.kind==='periodization'&&owningSeriesId(parent.id)===selectedSeriesId.value?parent:undefined;
}
const createEventPeriod=computed(()=>timelineParent(createParentId.value));
const editEventPeriod=computed(()=>timelineParent(selected.value?.parentId));
function owningSeriesId(nodeId: string | null): string | null {
  const visited = new Set<string>();
  let node = nodeId ? byId.value.get(nodeId) : undefined;
  while (node && !visited.has(node.id)) {
    visited.add(node.id);
    if (node.kind === 'series') return node.id;
    node = node.parentId ? byId.value.get(node.parentId) : undefined;
  }
  return null;
}
function areaForKind(kind: ReaderKind): Filter {
  if (kind === 'category' || kind === 'tip' || kind === 'tipSection') return 'tips';
  if (kind === 'language' || kind === 'word' || kind === 'grammar') return 'dictionaries';
  if (kind === 'periodization' || kind === 'event') return 'timeline';
  return 'stories';
}
const canonicalMode = computed(() => Boolean(props.canonicalTarget || props.canonicalCreate));
const canonicalKind = computed<ReaderKind | null>(() => {
  if (!auth.value?.authenticated) return null;
  if (props.canonicalCreate && createOpen.value) return createKind.value;
  if (props.canonicalTarget && selected.value?.id === props.canonicalTarget.nodeId) return selected.value.kind;
  return null;
});
const canonicalTitle = computed(() => {
  const action = props.canonicalCreate ? t('studioCreate') : t('pubEdit');
  const kind = canonicalKind.value;
  return kind ? kinds.value[kind] + '：' + (props.canonicalCreate ? action : selected.value?.draft.title ?? action) : action;
});
const editorBreadcrumbs = computed<Array<{ label: string; to?: string }>>(() => {
  if (!canonicalMode.value) return [{label:t('home'),to:'/'},{label:t('studio')}];
  const items: Array<{ label: string; to?: string }> = [
    {label:t('home'),to:'/'}, {label:t('adminHome'),to:'/admin'},
    {label:kinds.value.series,to:adminGridPath(null,'series')},
  ];
  const kind = canonicalKind.value;
  const series = selectedSeries.value;
  if (kind && kind !== 'series' && series) {
    const root = '/admin/series/' + encodeURIComponent(series.id);
    const area = areaForKind(kind);
    const areaPath = root + '/' + (area === 'tips' ? 'settings' : area);
    items.push({label:series.draft.title,to:root}, {label:t(area),to:areaPath});
    if (kind === 'tipSection') {
      const parentId = props.canonicalCreate ? createParentId.value : selected.value?.parentId;
      const parent = parentId ? byId.value.get(parentId) : undefined;
      if (parent?.kind === 'tip') {
        items.push({label:kinds.value.tip,to:adminGridPath(series.id,'tip')},
          {label:parent.draft.title,to:adminEditPath(series.id,'tip',parent.id)});
      }
    } else {
      const grid = adminGridPath(series.id,kind);
      if (grid !== areaPath) items.push({label:kinds.value[kind],to:grid});
    }
  }
  items.push({label:canonicalTitle.value});
  return items;
});
async function chooseArea(next: Filter) {
  if (filter.value === next || busy.value || autosavingChapter.value) return;
  if (!await confirmDiscard()) return;
  cancelAutosaveTimer();
  if (selected.value?.kind === 'chapter') clearChapterRecovery(selected.value.id);
  createOpen.value = false;
  selectedId.value = null;
  filter.value = next;
  restoreEditor();
}
async function chooseSeries(event: Event) {
  const target = event.target as HTMLSelectElement;
  if (busy.value || autosavingChapter.value || !await confirmDiscard()) {
    target.value = selectedSeriesId.value ?? '';
    return;
  }
  cancelAutosaveTimer();
  if (selected.value?.kind === 'chapter') clearChapterRecovery(selected.value.id);
  selectedSeriesId.value = target.value || null;
  selectedId.value = null;
  filter.value = 'stories';
  createOpen.value = false;
  restoreEditor();
}
const createWordClasses = computed(() => {
  const language = createParentId.value ? byId.value.get(createParentId.value) : null;
  if (language?.kind !== 'language') return [];
  try {
    return parseLanguageWordClasses(language.draft.details.wordClasses ?? '[]')
      .map(entry => ({ id: entry.id, title: entry.name }));
  } catch { return []; }
});
const activeWordLanguages = computed(() => {
  const language = selected.value?.parentId ? byId.value.get(selected.value.parentId) : null;
  return language?.kind === 'language'
    ? nodes.value.filter(node => node.kind === 'language' && node.parentId === language.parentId)
        .map(node => ({id:node.id,title:node.draft.title}))
    : [];
});
const activeWordClasses = computed(() => {
  const language = selected.value?.parentId ? byId.value.get(selected.value.parentId) : null;
  if (language?.kind !== 'language') return [];
  try {
    return parseLanguageWordClasses(language.draft.details.wordClasses ?? '[]')
      .map(entry => ({ id: entry.id, title: entry.name }));
  } catch { return []; }
});
const activeWordReferences = computed(() => {
  const languageIds = new Set(activeWordLanguages.value.map(node => node.id));
  return nodes.value.filter(node => node.kind === 'word' && node.parentId && languageIds.has(node.parentId))
    .map(node => ({id:node.id,title:node.draft.title,parentId:node.parentId}));
});
const spellingWarnings = computed(() => {
  if (selected.value?.kind !== 'word') return [];
  return diagnoseWordSpelling({ nodes: nodes.value }, selected.value.id, form.title)
    .map(warning => ({ ...warning, message: localizeSpellingWarning(warning.code, t) }));
});
const kindOrder: Record<ReaderKind, number> = {
  series: 0, volume: 0, part: 0, chapter: 0,
  category: 1, tip: 0, tipSection: 0,
  language: 2, word: 0, grammar: 1,
  periodization: 3, event: 0,
};
const ordered = computed(() => {
  const indexed = new Map<string | null,AuthorNode[]>();
  for (const node of nodes.value) {
    const bucket = indexed.get(node.parentId) ?? [];
    bucket.push(node);
    indexed.set(node.parentId,bucket);
  }
  for (const bucket of indexed.values()) bucket.sort((a,b) => kindOrder[a.kind] - kindOrder[b.kind] || a.order - b.order || a.draft.title.localeCompare(b.draft.title, 'ja'));
  const out: {node:AuthorNode; depth:number}[] = [];
  const visited = new Set<string>();
  function visit(parentId: string | null,depth:number) {
    for (const node of indexed.get(parentId) ?? []) {
      if (visited.has(node.id) || depth > 12) continue;
      visited.add(node.id);
      if (filters.value[filter.value].kinds.includes(node.kind)) out.push({node,depth});
      visit(node.id, depth+1);
    }
  }
  // A series must be chosen before its materials can enter this editor tree.
  if (selectedSeriesId.value) visit(selectedSeriesId.value, 0);
  return out;
});
// Refreshing the current node after publication must preserve the editing buffer.
// Loading a different item initializes that item's saved draft instead.
watch(() => selected.value?.id, () => { cancelAutosaveTimer(); restoreEditor(); }, { immediate: true });
// Watch the complete chapter form (including the page array), not just a dirty
// boolean that remains true through successive edits.
watch(() => JSON.stringify({ id: selectedId.value, title: form.title,
  pages: chapterPages.value, details: form.details }), () => {
  if (selected.value?.kind !== 'chapter' || !auth.value?.authenticated) return;
  if (editorDirty.value) {
    persistChapterRecovery();
    scheduleChapterAutosave();
  } else if (!autosavingChapter.value && !chapterRecovery.value) {
    clearChapterRecovery(selected.value.id);
  }
}, { flush: 'post' });


async function readAuthorSnapshot() {
  const response = await $fetch.raw<AuthorNode[]>('/api/admin/nodes');
  if (!Array.isArray(response._data)) throw new Error('Missing author nodes');
  const sampled = Number(response.headers.get('X-Eternalia-Server-Time'));
  return { nodes: response._data, sampled: Number.isSafeInteger(sampled) && sampled > 0 ? sampled : null };
}
async function load(): Promise<boolean> {
  try {
    const snapshot = await readAuthorSnapshot();
    if (isDisposed()) return false;
    nodes.value = snapshot.nodes;
    setServerTime(snapshot.sampled);
    if (!nodes.value.some(n => n.id === selectedId.value)) selectedId.value = null;
    if (!seriesList.value.some(n => n.id === selectedSeriesId.value)) selectedSeriesId.value = null;
    errorText.value = '';
    return true;
  } catch (e: unknown) {
    setServerTime(null);
    errorText.value = t('studioLibraryLoadError');
    return false;
  }
}
function captureDuplicateSource(): DuplicateWordSource | null {
  if (createOpen.value && createKind.value === 'word' && createParentId.value) {
    const seriesId = owningSeriesId(createParentId.value);
    if (!seriesId) return null;
    return {kind:'create',path:studioRoute.path,seriesId,languageId:createParentId.value,
      title:createTitle.value,isPublic:createWordIsPublic.value,partOfSpeechId:createWordPartOfSpeech.value,
      definition:createWordDefinition.value};
  }
  const node = selected.value;
  if (node?.kind !== 'word' || !node.parentId) return null;
  const seriesId = owningSeriesId(node.id);
  if (!seriesId) return null;
  return {kind:'edit',path:studioRoute.path,seriesId,languageId:node.parentId,nodeId:node.id,revision:recoveredWordRevision.value ?? node.revision,
    title:form.title,body:form.body,details:{...form.details}};
}
function duplicateTarget(error: unknown): string | null {
  const e = error as {statusCode?:number;status?:number;data?:{code?:string;existingWordId?:unknown}} | null;
  return e && (e.statusCode ?? e.status) === 409 && e.data?.code === 'duplicate-spelling' &&
    typeof e.data.existingWordId === 'string' && e.data.existingWordId.length > 0 ? e.data.existingWordId : null;
}
function prepareIncoming(source: DuplicateWordSource): WordMeaning[] {
  if (source.kind === 'create') return source.partOfSpeechId || source.definition
    ? [{id:crypto.randomUUID(),partOfSpeechId:source.partOfSpeechId,definition:source.definition,etymologies:[]}] : [];
  const raw = source.details.meanings ?? '[]';
  parseWordMeanings(raw);
  // The copied records are new meanings; the original word's IDs, values and
  // published snapshot remain untouched. Preserve all author-entered values.
  return (JSON.parse(raw) as WordMeaning[]).map(meaning => ({...meaning,id:crypto.randomUUID(),
    etymologies:meaning.etymologies.map(origin=>({...origin,id:crypto.randomUUID()}))}));
}
function prepareHandoff(snapshot: AuthorNode[], handoff: DuplicateWordHandoff):
  {target:AuthorNode;language:AuthorNode;meanings:string} | DuplicateWordFailure {
  const source = handoff.source;
  const language = snapshot.find(n=>n.id===source.languageId && n.kind==='language' && n.parentId===source.seriesId);
  const target = snapshot.find(n=>n.id===handoff.targetId && n.kind==='word' && n.parentId===source.languageId);
  if (!language || !target || (source.kind==='edit' && source.nodeId===target.id) ||
      (target.draft.title.trim()!==source.title.trim() && target.published?.value.title.trim()!==source.title.trim())) {
    return 'studioWordDuplicateNotFound';
  }
  try {
    const raw = target.draft.details.meanings ?? '[]';
    const existing = parseWordMeanings(raw);
    if (existing.length + handoff.incoming.length > 30) return 'studioWordDuplicateLimit';
    const classes = new Set(parseLanguageWordClasses(language.draft.details.wordClasses ?? '[]').map(c=>c.id));
    const meanings = appendDuplicateWordMeaning(raw,handoff.incoming);
    for (const meaning of parseWordMeanings(meanings)) {
      if (!classes.has(meaning.partOfSpeechId)) return 'studioWordDuplicateInvalid';
      for (const origin of meaning.etymologies) {
        if (origin.languageId && !snapshot.some(n=>n.id===origin.languageId && n.kind==='language' && n.parentId===source.seriesId))
          return 'studioWordDuplicateInvalid';
        if (origin.wordId && !snapshot.some(n=>n.id===origin.wordId && n.kind==='word' && n.parentId===origin.languageId))
          return 'studioWordDuplicateInvalid';
      }
    }
    return {target,language,meanings};
  } catch { return 'studioWordDuplicateInvalid'; }
}
function isHandoffNavigation(to: string, from: string): boolean {
  const handoff = duplicateHandoff.value;
  if (!handoff) return false;
  return handoff.phase==='pending' ? from===handoff.source.path && to===handoff.targetPath
    : from===handoff.targetPath && to===handoff.source.path;
}
function showHandoffFailure(reason: DuplicateWordFailure) {
  statusText.value=''; errorText.value=t(reason);
}
function showHandoffSuccess(handoff: DuplicateWordHandoff, prepared: {target:AuthorNode;language:AuthorNode;meanings:string}) {
  wordMeanings.value=prepared.meanings;
  statusText.value='';
  const key = handoff.incoming.length===0 ? 'studioWordDuplicateEmptyRedirect'
    : handoff.source.kind==='edit' ? 'studioWordDuplicateRenameRedirect' : 'studioWordDuplicateRedirect';
  errorText.value=t(key)+' '+prepared.language.draft.title+' / '+prepared.target.draft.title;
}
const handoffRecoveryAvailable = computed(()=>duplicateHandoff.value?.phase==='recover' &&
  (studioRoute.path===duplicateHandoff.value.source.path || studioRoute.path===duplicateHandoff.value.targetPath));
function restoreHandoffSource(): boolean {
  const handoff=duplicateHandoff.value;
  if (!handoff || handoff.phase!=='recover' || studioRoute.path!==handoff.source.path) return false;
  const source=handoff.source;
  if (source.kind==='create') {
    if (!createOpen.value || createKind.value!=='word' || createParentId.value!==source.languageId) return false;
    createTitle.value=source.title; createWordIsPublic.value=source.isPublic;
    createWordPartOfSpeech.value=source.partOfSpeechId; createWordDefinition.value=source.definition;
  } else {
    if (selectedId.value!==source.nodeId || selected.value?.parentId!==source.languageId) return false;
    form.title=source.title;form.body=source.body;form.details={...source.details};
    recoveredWordRevision.value=source.revision;
  }
  duplicateHandoff.value=null;
  showHandoffFailure(handoff.failure ?? 'studioWordDuplicateNavigationFailed');
  return true;
}
async function returnToHandoffSource(reason?: DuplicateWordFailure) {
  const handoff=duplicateHandoff.value;
  if (!handoff) return;
  duplicateHandoff.value={...handoff,phase:'recover',failure:reason ?? handoff.failure ?? 'studioWordDuplicateNavigationFailed'};
  showHandoffFailure(duplicateHandoff.value.failure!);
  if (studioRoute.path===handoff.source.path) {
    if (!restoreHandoffSource()) await initializeEditor();
    return;
  }
  try { await navigateTo(handoff.source.path,{replace:true}); }
  catch { /* Keep the complete source buffer for the visible retry action. */ }
}
async function handoffDuplicate(source: DuplicateWordSource, targetId: string) {
  statusText.value='';
  if (JSON.stringify(captureDuplicateSource())!==JSON.stringify(source)) {
    showHandoffFailure('studioWordDuplicateChanged');return;
  }
  if (source.kind==='edit') {
    const saved=selected.value?.draft;
    // A word's separate body/detail fields cannot be silently converted to a
    // meaning or discarded. Keep the full source editor when they differ.
    const otherDetails=(details:Record<string,string>)=>Object.fromEntries(Object.entries(details).filter(([key])=>key!=='meanings').sort(([a],[b])=>a.localeCompare(b)));
    if (!saved || source.body!==saved.body || JSON.stringify(otherDetails(source.details))!==JSON.stringify(otherDetails(saved.details))) {
      showHandoffFailure('studioWordDuplicateChanged');return;
    }
  }
  busy.value=true;
  try {
    let incoming:WordMeaning[];
    try { incoming=prepareIncoming(source); } catch { showHandoffFailure('studioWordDuplicateInvalid');return; }
    const targetPath=adminEditPath(source.seriesId,'word',targetId);
    const handoff:DuplicateWordHandoff={source,targetId,targetPath,incoming,phase:'pending'};
    let snapshot:AuthorNode[], sampled:number|null;
    try { const loaded=await readAuthorSnapshot();snapshot=loaded.nodes;sampled=loaded.sampled; }
    catch { showHandoffFailure('studioWordDuplicateNotFound');return; }
    if (JSON.stringify(captureDuplicateSource())!==JSON.stringify(source)) { showHandoffFailure('studioWordDuplicateChanged');return; }
    const prepared=prepareHandoff(snapshot,handoff);
    if (typeof prepared==='string') { showHandoffFailure(prepared);return; }
    if (props.canonicalTarget || props.canonicalCreate) {
      duplicateHandoff.value=handoff;
      // Do not close, reset, or mark the source form clean before navigation.
      // Its complete buffer survives until the target has accepted it.
      try {
        const result=await navigateTo(targetPath,{replace:true});
        if(result===false || (result && typeof result==='object' && 'type' in result)) {
          duplicateHandoff.value=null;showHandoffFailure('studioWordDuplicateNavigationFailed');
        }
      } catch {
        duplicateHandoff.value=null;showHandoffFailure('studioWordDuplicateNavigationFailed');
      }
    } else {
      nodes.value=snapshot;setServerTime(sampled);createOpen.value=false;selectedId.value=prepared.target.id;
      selectedSeriesId.value=source.seriesId;filter.value='dictionaries';
      await nextTick();restoreEditor();showHandoffSuccess(handoff,prepared);
    }
  } finally { busy.value=false; }
}
async function initializeEditor() {

  if (auth.value?.authenticated) {
    const loaded = await load();
    if (props.canonicalTarget) {
      const { seriesId, nodeId, kind } = props.canonicalTarget;
      const handoff=duplicateHandoff.value;
      const receiving=handoff?.phase==='pending' && handoff.targetId===nodeId && handoff.source.seriesId===seriesId && kind==='word';
      if (!loaded) { if(receiving)await returnToHandoffSource('studioWordDuplicateNotFound');return; }
      // Recheck against this editor's own fresh author snapshot.
      const target = byId.value.get(nodeId);
      if (!target || target.kind !== kind || owningSeriesId(nodeId) !== seriesId) {
        if(receiving)await returnToHandoffSource('studioWordDuplicateNotFound');
        else errorText.value = t('readerErrorNotPublic');
        return;
      }
      selectedId.value = nodeId;
      selectedSeriesId.value = seriesId;
      filter.value = areaForKind(kind);
      await nextTick();
      if(receiving && handoff) {
        const prepared=prepareHandoff(nodes.value,handoff);
        if(typeof prepared==='string'){await returnToHandoffSource(prepared);return;}
        restoreEditor();showHandoffSuccess(handoff,prepared);duplicateHandoff.value=null;
      } else if(handoff?.phase==='recover') {
        restoreEditor();restoreHandoffSource();
      }
      if (kind === 'chapter') restoreChapterPreview(target, seriesId);
      return;
    }
    if(props.canonicalCreate){
      if(!loaded)return;
      const {seriesId,parentId,kind}=props.canonicalCreate;
      const parent=parentId?byId.value.get(parentId):undefined;
      const root=seriesId===null&&parentId===null;
      const relation=root?'none':parent&&owningSeriesId(parent.id)===seriesId?'same':'invalid';
      const matches=root?kind==='series':!!parent&&children[parent.kind].includes(kind as ReaderKind);
      if(!canonicalCreateAdmission(auth.value?.authenticated===true,root?'root':'child',relation,matches)){
        errorText.value=t('studioInvalidCreateLink');
        return;
      }
      await openCreate(parentId,kind as ReaderKind);
      restoreHandoffSource();
      return;
    }
    const requestedCreate = studioRoute.query.create;
    if (requestedCreate !== undefined) {
      const queryParent = studioRoute.query.parent;
      const parentId = queryParent === undefined ? null :
        typeof queryParent === 'string' ? queryParent : undefined;
      const parent = parentId ? byId.value.get(parentId) : null;
      const parentKind = parentId === null ? 'root' : parent?.kind;
      if (typeof requestedCreate === 'string' && parentId !== undefined && parentKind &&
          children[parentKind].includes(requestedCreate as ReaderKind)) {
        selectedSeriesId.value = owningSeriesId(parentId);
        filter.value = areaForKind(requestedCreate as ReaderKind);
        await openCreate(parentId, requestedCreate as ReaderKind);
      } else {
        errorText.value = t('studioInvalidCreateLink');
      }
    } else {
      const requested = typeof studioRoute.query.item === 'string' ? studioRoute.query.item :
        (['volumeId','partId','chapterId','categoryId','tipId','languageId','wordId','periodId','eventId','seriesId','grammarId','sectionId','id']
          .map(key=>studioRoute.params[key]).find(value=>typeof value==='string') as string|undefined);
      if (typeof requested === 'string' && nodes.value.some(node => node.id === requested)) {
        selectedId.value = requested;
        selectedSeriesId.value = owningSeriesId(requested);
        filter.value = areaForKind(byId.value.get(requested)!.kind);
      }
    }
  }
}
onMounted(async () => {
  await refreshAuth();
  window.addEventListener('beforeunload', beforeUnload);
  if (auth.value?.authenticated) window.addEventListener('online', retryChapterAutosave);
  await initializeEditor();
});

async function reloadNodes() {
  if (!await confirmDiscard()) return;
  cancelAutosaveTimer();
  if (await load()) {
    if (selected.value?.kind === 'chapter') clearChapterRecovery(selected.value.id);
    restoreEditor();
  }
}

async function runChange(work: () => Promise<void | false>, okText:string, reloadAfter = true) {
  if (busy.value || autosavingChapter.value) return;
  cancelAutosaveTimer();
  busy.value = true; errorText.value=''; statusText.value='';
  try {
    if (await work() === false) return;
    if (!reloadAfter || await load()) {
      statusText.value = okText;
      if (selected.value?.kind === 'chapter' && !editorDirty.value) {
        clearChapterRecovery(selected.value.id);
        autosaveConflict = false;
        autosaveStatus.value = 'saved';
      }
    } else {
      errorText.value = t('studioPostUpdateRefreshError');
    }
  } catch (e: unknown) {
    errorText.value = localizeApiError(e, language.value, t, t('studioSaveError'));
  } finally {
    busy.value = false;
    if (selected.value?.kind === 'chapter' && editorDirty.value) scheduleChapterAutosave();
  }
}
async function openCreate(parentId: string | null, preferredKind?: ReaderKind) {
  if (busy.value || autosavingChapter.value || !await confirmDiscard()) return;
  if (selected.value?.kind === 'chapter') clearChapterRecovery(selected.value.id);
  cancelAutosaveTimer();
  restoreEditor();
  createParentId.value = parentId;
  if (parentId) selectedSeriesId.value = owningSeriesId(parentId);
  else selectedSeriesId.value = null;
  const parent = parentId ? byId.value.get(parentId) : null;
  const allowedKinds = children[parent?.kind || 'root'];
  createKind.value = preferredKind && allowedKinds.includes(preferredKind)
    ? preferredKind : allowedKinds[0] || 'series';
  createTitle.value = '';
  createTimelineYear.value = '';
  createBody.value = '';
  createUsagePeriod.value = '';
  createWordIsPublic.value = true;
  createWordPartOfSpeech.value = '';
  createWordDefinition.value = '';
  createCategoryPresets.value = '[]';
  createTipTags.value = '[]';
  createTipRelatedIds.value = '[]';
  createGeneration.value++;
  createOpen.value = true;
}
async function createItem() {
  if (!validateTitle()) return;
  const yearKey=timelineYearKey(createKind.value);
  if(yearKey && invalidTimelineYear(createTimelineYear.value)){rejectTimelineYear();return;}
  const attempt = {
    partOfSpeechId: createWordPartOfSpeech.value.trim(),
    definition: createWordDefinition.value.trim(),
  };
  const source = captureDuplicateSource();
  const duplicateOutcome: { wordId: string | null } = { wordId: null };
  let createdId = '';
  await runChange(async () => {
    let response: { id: string };
    try {
      response = await $fetch<{id:string}>('/api/admin/nodes', {
        method:'POST',
        body:{
          kind: createKind.value, parentId:createParentId.value,
          ...(createKind.value === 'word' ? { isPublic: createWordIsPublic.value } : {}),
          content:{
            title:createTitle.value.trim(), body:createBodyLabel.value ? createBody.value : '',
            ...(createKind.value === 'chapter' ? { pages:[''] } : {}),
            details:createKind.value === 'category' ? { presets:createCategoryPresets.value } :
              createKind.value === 'word' ? { meanings: attempt.partOfSpeechId || attempt.definition
                ? JSON.stringify([{id:crypto.randomUUID(),...attempt,etymologies:[]}]) : '[]' } :
              createKind.value === 'language' ? {characters:'[]',wordClasses:'[]',usagePeriod:createUsagePeriod.value} :
              createKind.value === 'tip' ? {tagIds:createTipTags.value,relatedTipIds:createTipRelatedIds.value} :
              yearKey ? {[yearKey]:createTimelineYear.value} : {},
          },
        },
      });
    } catch (error: unknown) {
      const targetId=duplicateTarget(error);
      if (source?.kind==='create' && targetId) {
        duplicateOutcome.wordId=targetId;
        return false as const;
      }
      throw error;
    }
    createOpen.value = false;
    selectedId.value = response.id;
    // The new child is not in byId until the server readback. Resolve its
    // series from its already-validated parent to keep the creation context.
    selectedSeriesId.value = createKind.value === 'series'
      ? response.id : owningSeriesId(createParentId.value);
    filter.value = areaForKind(createKind.value);
    createdId = response.id;
  }, t('studioCreated'));
  if (createdId && (props.canonicalCreate || studioRoute.query.create)) {
    await nextTick();
    const seriesId=selectedSeriesId.value;
    if(seriesId && selected.value?.id===createdId){
      restoreEditor();
      await navigateTo(adminEditPath(seriesId,createKind.value,createdId), {replace:true});
    }
  }
  if (source?.kind==='create' && duplicateOutcome.wordId) await handoffDuplicate(source,duplicateOutcome.wordId);
}
async function saveDraft() {
  let node = selected.value;
  if (!node || autosavingChapter.value || !validateTitle()) return;
  const yearKey=timelineYearKey(node.kind);
  if(yearKey && invalidTimelineYear(form.details[yearKey])){rejectTimelineYear();return;}
  if (node.kind === 'chapter' && autosaveConflict) {
    if (!await showConfirmation(t('studioAutosaveConflictConfirm'))) return;
    if (!await load()) return;
    node = selected.value;
    if (!node) return;
  }
  if (node.kind === 'chapter' && (chapterPages.value.length > 1000 || chapterBodyLength.value > 100000)) {
    errorText.value = t('studioBodyTooLong');
    return;
  }
  const source=captureDuplicateSource();
  const duplicateOutcome:{wordId:string|null}={wordId:null};
  await runChange(async () => {
    try {
      await $fetch('/api/admin/nodes/' + node.id, {
        method:'PATCH',
        body: { expectedRevision:recoveredWordRevision.value ?? node.revision,content:{
          title:form.title,
          body:node.kind === 'chapter' ? joinChapterPages(chapterPages.value) : form.body,
          ...(node.kind === 'chapter' ? { pages: [...chapterPages.value] } : {}),
          details:{...form.details},
        }},
      });
      recoveredWordRevision.value=null;
    } catch(error:unknown) {
      const targetId=duplicateTarget(error);
      if(source?.kind==='edit' && targetId){duplicateOutcome.wordId=targetId;return false as const;}
      throw error;
    }
  }, t('studioDraftSaved'));
  if(source?.kind==='edit' && duplicateOutcome.wordId)await handoffDuplicate(source,duplicateOutcome.wordId);
}
async function moveTipCategory() {
  const node = selected.value;
  if (!node || node.kind !== 'tip' || moveCategoryTarget.value === node.parentId) return;
  if (editorDirty.value) {
    errorText.value = t('studioMoveSaveFirst');
    return;
  }
  const categoryId = moveCategoryTarget.value;
  await runChange(async () => {
    await $fetch('/api/admin/nodes/' + node.id + '/move-category', {
      method: 'POST', body: { expectedRevision: node.revision, targetCategoryId: categoryId },
    });
  }, t('studioMoveCategorySaved'));
}
async function updateOwnPublication(kind:'snapshot'|'visibility'|'date') {
  const node=selected.value;
  if(!node||busy.value||autosavingChapter.value)return;
  const operation = kind==='snapshot' ? snapshotActionMessages(node)
    : kind==='visibility' ? visibilityActionMessages(node,!node.isPublic) : null;
  if(kind==='visibility'&&operation?.success===null){errorText.value=t('pubPublishFirst');return;}
  if(operation&&!await showConfirmation(t(operation.confirmation), [
    ...publicationTargetParents(node,byId.value,!props.canonicalTarget).map(parent=>kinds.value[parent.kind]+' '+parent.draft.title),
    kinds.value[node.kind]+' '+node.draft.title,
    t('pubDateLabel')+(node.publicSince===null?t('pubUnset'):formatJstDisplay(node.publicSince,language.value)),
  ],{accept:t(operation.label),cancel:t('dialogCancel')}))return;
  if(selected.value?.id!==node.id || busy.value || autosavingChapter.value)return;
  const nextDate=publicStartInput.value?parseJstLocalDateTime(publicStartInput.value):null;
  if(kind==='date'&&(publicStartField.value?.validity.badInput || (publicStartInput.value && nextDate===null))){
    publicStartError.value=true;
    errorText.value=''; statusText.value=''; publicStartField.value?.focus(); return;
  }
  if(kind==='date'&&!node.published){errorText.value=t('pubPublishFirst');return;}
  await runChange(async()=>{
    const endpoint=kind==='snapshot'?'publish':'visibility';
    await $fetch('/api/admin/nodes/'+encodeURIComponent(node.id)+'/'+endpoint,{
      method:'POST',body:kind==='snapshot'?{expectedRevision:node.revision}:{
        expectedRevision:node.revision,
        isPublic:kind==='visibility'?!node.isPublic:node.isPublic,
        publicSince:kind==='date'?nextDate:node.publicSince,
      },
    });
  },operation?.success?t(operation.success):t('pubDateSaved'));
}
async function softDeleteSelected() {
  const node = selected.value;
  if (!node || !canSoftDeleteOwnState(node) || !await confirmDiscard() ||
      !await showConfirmation(t('studioSoftDeleteConfirm'), [node.draft.title])) return;
  await runChange(async () => {
    await $fetch('/api/admin/nodes/' + node.id + '/soft-delete', {
      method: 'POST', body: { expectedRevision: node.revision },
    });
    if (node.kind === 'chapter') clearChapterRecovery(node.id);
  }, t('studioSoftDeleted'));
}
async function logout() {
  if (!await confirmDiscard()) return;
  await runChange(async () => {
    await $fetch('/api/auth/logout',{method:'POST',body:{}});
    cancelAutosaveTimer();
    clearAllChapterRecoveries();
    chapterPreviewHandoff.value = null;
    selectedId.value=null;
    nodes.value=[];
    setServerTime(null);
    await refreshAuth();
    await refreshNuxtData('eternalia-author-menu-auth');
  }, t('studioLoggedOut'), false);
}
</script>

<template>
  <div>
    <TopicPath :items="editorBreadcrumbs" />
    <ReaderPanel>
      <PageTitle v-if="canonicalMode" :title="canonicalTitle" />
      <div v-else class="studio-title">
        <div>
                     <h1>{{ t('studio') }}</h1>
          <p>{{ t('studioDraftVsPublication') }}</p>
        </div>
        <div v-if="auth?.authenticated" class="action-row">
          <NuxtLink :to="selectedSeriesId ? '/admin/series/' + encodeURIComponent(selectedSeriesId) + '/publication' : '/studio/publication'">{{ t('studioPublicationManagement') }}</NuxtLink>
          <NuxtLink :to="{ path: '/studio/order', query: selectedSeriesId ? { series: selectedSeriesId } : {} }">{{ t('studioReorder') }}</NuxtLink>
          <NuxtLink to="/studio/memos">{{ t('studioMemos') }}</NuxtLink>
          <button class="inline-action" type="button" @click="logout">{{ t('studioLogout') }}</button>
        </div>
      </div>
      <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
      <div v-else-if="!auth?.configured" role="alert">
        <p>{{ t('studioAuthNotConfigured') }}</p>
        <p class="note">{{ t('studioAnonymousReadable') }}</p>
      </div>
      <div v-else-if="!auth.authenticated">
        <p>{{ t('studioLoginRequired') }}</p>
        <a class="inline-action action-primary login-link" href="/api/auth/discord">{{ t('studioDiscordLogin') }}</a>
      </div>
      <template v-else>
        <p v-if="statusText" class="status-success" role="status">{{ statusText }}</p>
        <p v-if="errorText" class="error-text" role="alert">{{ errorText }}</p>
        <button v-if="handoffRecoveryAvailable" type="button" class="inline-action" :disabled="busy" @click="returnToHandoffSource()">{{ t('studioWordDuplicateRecover') }}</button>
        <div class="studio-grid">
          <aside v-if="!props.canonicalTarget && !props.canonicalCreate" class="studio-sidebar" :aria-label="t('studioAuthorLibrary')">
            <div class="section-header">
              <h2>{{ t('studioKindSeries') }}</h2>
              <button class="inline-action" type="button" :disabled="busy || autosavingChapter" @click="reloadNodes">{{ t('studioReload') }}</button>
            </div>
            <label>{{ t('searchSelectSeries') }}
              <select :value="selectedSeriesId ?? ''" :disabled="busy || autosavingChapter" @change="chooseSeries">
                <option value="">{{ t('searchSelectSeries') }}</option>
                <option v-for="series in seriesList" :key="series.id" :value="series.id">{{ series.draft.title }}</option>
              </select>
            </label>
            <button type="button" class="inline-action" :disabled="busy || autosavingChapter"
              @click="openCreate(null)">{{ t('studioNewSeries') }}</button>
            <template v-if="selectedSeries">
              <button type="button" class="inline-action" :disabled="busy || autosavingChapter"
                @click="selectNode(selectedSeries.id)">{{ t('studioKindSeries') }}：{{ selectedSeries.draft.title }}</button>
              <h3>{{ t('studioMaterialType') }}</h3>
            <div class="filter-row" role="group" :aria-label="t('studioMaterialType')">
              <button v-for="(f, key) in filters" :key="key" class="inline-action"
                type="button" :disabled="busy || autosavingChapter" :aria-pressed="filter === key"
                @click="chooseArea(key as Filter)">{{ f.label }}</button>
            </div>
            <button type="button" class="inline-action" :disabled="busy || autosavingChapter"
              @click="openCreate(selectedSeries.id, firstKindByArea[filter])">{{ t('studioAddItem') }}</button>
            <ul class="node-list">
              <li v-for="entry in ordered" :key="entry.node.id">
                <button class="node-button" type="button" :disabled="busy || autosavingChapter" :aria-pressed="selectedId === entry.node.id"
                  :style="{ paddingInlineStart: 10 + entry.depth * 13 + 'px' }"
                  @click="selectNode(entry.node.id)">
                  <small class="note">{{ kinds[entry.node.kind] }}</small>
                  {{ entry.node.draft.title }}
                </button>
              </li>
            </ul>
            <p v-if="!ordered.length" class="note">{{ t('studioEmpty') }}</p>
            <button v-if="selected && children[selected.kind].length" class="inline-action" type="button"
              :disabled="busy || autosavingChapter" @click="openCreate(selected.id)">{{ t('studioAddChild') }}</button>
            </template>
            <p v-else class="note">{{ t('searchChooseSeries') }}</p>
          </aside>
          <section class="studio-editor" :aria-label="t('studioEditorForm')">
            <form v-if="createOpen" class="create-form" @submit.prevent="createItem">
              <h2 v-if="!canonicalMode">{{ t('studioAddItem') }}</h2>
              <p v-if="props.canonicalCreate" class="create-kind">{{ t('studioKindLabel') }}：{{ kinds[createKind] }}</p>
              <label v-else>{{ t('studioKindLabel') }}
                <select v-model="createKind">
                  <option v-for="kind in creationChoices" :key="kind" :value="kind">{{ kinds[kind] }}</option>
                </select>
              </label>
              <p v-for="parent in createContextParents" :key="parent.id" class="create-parent note">{{ kinds[parent.kind] }}：{{ parent.draft.title }}</p>
              <p v-if="(createKind==='tip'||createKind==='tipSection') && createSettingParent" class="tip-create-parent note">{{ kinds[createSettingParent.kind] }}：{{ createSettingParent.draft.title }}</p>
              <TimelineYearEditor ref="timelineYearField" v-if="createKind==='event'" kind="event" v-model="createTimelineYear"
                :period-title="createEventPeriod?.draft.title" :offset="createEventPeriod?.draft.details.relativeYears" />
              <label>{{ titleLabel }}<input ref="titleField" v-model="createTitle" maxlength="150" required
                :aria-invalid="titleError?'true':undefined" :aria-describedby="titleError?titleErrorId:undefined" @invalid.prevent="validateTitle()" /></label>
              <p v-if="titleError" :id="titleErrorId" class="error-text" role="alert">{{ titleError }}</p>
              <TimelineYearEditor ref="timelineYearField" v-if="createKind==='periodization'" kind="periodization" v-model="createTimelineYear" />
              <label v-if="createKind==='language'">{{ t('languageUsagePeriod') }}<input v-model="createUsagePeriod" maxlength="10000" /></label>
              <label v-if="createBodyLabel">{{ t(createBodyLabel) }}
                <textarea v-model="createBody" rows="5" maxlength="100000" />
              </label>
              <CategoryPresetEditor v-if="createKind==='category'" v-model="createCategoryPresets" />
              <TipLinksEditor v-if="createKind==='tip'" :key="createGeneration" v-model:tags="createTipTags" v-model:related-tip-ids="createTipRelatedIds"
                :parent-id="createParentId ?? undefined" :nodes="nodes">
                <template #sections>
                  <section class="tip-preset-preview">
                    <h3>{{ t('tipPresetPreview') }}</h3>
                    <p class="note">{{ t('tipPresetPreviewNote') }}</p>
                    <p v-if="createTipPresets===null" role="alert" class="error-text">{{ t('presetParseError') }}</p>
                    <p v-else-if="!createTipPresets.length" class="note">{{ t('tipPresetEmpty') }}</p>
                    <ol v-else class="tip-preset-list">
                      <li v-for="(preset,index) in createTipPresets" :key="index">
                        <strong>{{ preset.title }}</strong>
                        <p class="preset-template-text">{{ preset.body }}</p>
                      </li>
                    </ol>
                  </section>
                </template>
              </TipLinksEditor>
              <AuthorReferencePanel v-if="(createKind==='event'||createKind==='tip') && selectedSeriesId" :selected-id="selectedSeriesId" :nodes="nodes" />
              <label v-if="createKind === 'word'" class="create-visibility-option">
                <input v-model="createWordIsPublic" type="checkbox" />
                {{ t('studioWordInitialVisibility') }}
              </label>
              <p v-if="createKind === 'word'" class="note">{{ t('studioWordInitialVisibilityNote') }}</p>
              <template v-if="createKind === 'word'">
                <label>{{ t('studioWordCreatePartOfSpeech') }}
                  <select v-model="createWordPartOfSpeech" :disabled="!wordClassInputPolicy(createWordClasses.length > 0, false).choiceEnabled">
                    <option value="">{{ t('wordUnspecified') }}</option>
                    <option v-for="entry in createWordClasses" :key="entry.id" :value="entry.id">{{ entry.title }}</option>
                  </select>
                </label>
                <p v-if="!createWordClasses.length" class="note">{{ t('wordClassMasterEmpty') }}</p>
                <label>{{ t('studioWordCreateDefinition') }}
                  <textarea v-model="createWordDefinition" maxlength="2000" rows="3" />
                </label>
              </template>
              <div class="action-row">
                <button class="inline-action action-primary" type="submit" :disabled="busy">{{ t('studioCreate') }}</button>
                <button class="inline-action" type="button" :disabled="busy" @click="cancelCreate">{{ t('studioCancel') }}</button>
              </div>
            </form>
            <template v-else-if="selected">
              <h2 v-if="!canonicalMode">{{ kinds[selected.kind] }}：{{ selected.draft.title }}</h2>
              <p v-for="parent in editContextParents" :key="parent.id" class="edit-parent note">{{ kinds[parent.kind] }}：{{ parent.draft.title }}</p>
              <p v-if="tipSectionParent && selectedSeriesId" class="tip-section-parent">
                <NuxtLink :to="adminEditPath(selectedSeriesId,'tip',tipSectionParent.id)">{{ t('tipSectionBack') }}：{{ tipSectionParent.draft.title }}</NuxtLink>
              </p>
              <p class="note">{{ t('studioDraftRevision') }} {{ selected.revision }}</p>
              <div v-if="selected.kind === 'chapter'" class="chapter-autosave" role="status">
                <p v-if="chapterRecovery">{{ t('studioRecoveryAvailable') }}
                  <button type="button" class="inline-action" @click="restoreChapterRecovery">{{ t('studioRecoverDraft') }}</button>
                </p>
                <p v-if="autosaveStatus === 'pending'">{{ t('studioAutosavePending') }}</p>
                <p v-else-if="autosaveStatus === 'saved'">{{ t('studioAutosaveSaved') }}</p>
                <p v-else-if="autosaveStatus === 'failed'" class="error-text">{{ t('studioAutosaveFailure') }}
                  <button type="button" class="inline-action" @click="retryChapterAutosave">{{ t('studioAutosaveRetry') }}</button>
                </p>
                <p v-else-if="autosaveStatus === 'conflict'" class="error-text" role="alert">{{ t('studioAutosaveConflict') }}</p>
              </div>
              <form @submit.prevent="saveDraft">
                <TimelineYearEditor ref="timelineYearField" v-if="selected.kind==='event'" kind="event" v-model="form.details.year"
                  :period-title="editEventPeriod?.draft.title" :offset="editEventPeriod?.draft.details.relativeYears" />
                <label>{{ titleLabel }}<input ref="titleField" v-model="form.title" maxlength="150" required
                  :aria-invalid="titleError?'true':undefined" :aria-describedby="titleError?titleErrorId:undefined" @invalid.prevent="validateTitle()" /></label>
                <p v-if="titleError" :id="titleErrorId" class="error-text" role="alert">{{ titleError }}</p>
                <label v-if="selected.kind==='language'">{{ t('languageUsagePeriod') }}<input v-model="form.details.usagePeriod" maxlength="10000" /></label>
                <TimelineYearEditor ref="timelineYearField" v-if="selected.kind==='periodization'" kind="periodization" v-model="form.details.relativeYears" />
                <ul v-if="selected.kind === 'word' && spellingWarnings.length" class="spelling-warnings" :aria-label="t('studioSpellingWarnings')">
                  <li v-for="warning in spellingWarnings" :key="warning.code">{{ warning.message }}</li>
                </ul>
                <div v-if="selected.kind === 'chapter'" class="manuscript-toolbar" role="group" :aria-label="t('studioManuscriptToolbar')">
                  <button type="button" class="inline-action" :disabled="busy || composingBody" @mousedown.prevent @click="insertMarkup('ruby')">{{ t('studioRubyButton') }}</button>
                  <nav class="page-controls" :aria-label="t('studioPageControls')">
                    <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === 0" @click="jumpPage(selectedPage - 1)">{{ t('studioPagePrevious') }}</button>
                    <label>{{ t('studioPageSelect') }}
                      <select :value="selectedPage" :disabled="busy || composingBody" @change="jumpPage(Number(($event.target as HTMLSelectElement).value))">
                        <option v-for="(_, index) in chapterPages" :key="index" :value="index">{{ index + 1 }} / {{ chapterPages.length }}</option>
                      </select>
                    </label>
                    <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === chapterPages.length - 1" @click="jumpPage(selectedPage + 1)">{{ t('studioPageNext') }}</button>
                    <button type="button" class="inline-action" :disabled="busy || composingBody" @click="addPageAfter">{{ t('studioPageButton') }}</button>
                    <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === 0" @click="reorderPage(-1)">{{ t('studioPageMoveUp') }}</button>
                    <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === chapterPages.length - 1" @click="reorderPage(1)">{{ t('studioPageMoveDown') }}</button>
                  </nav>
                </div>
                <label v-if="selected.kind === 'chapter'">{{ t('studioBodyLabel') }}
                  <textarea ref="bodyTextarea" class="manuscript-body" v-model="selectedPageBody" rows="14" maxlength="100000"
                    @compositionstart="composingBody = true" @compositionend="composingBody = false; scheduleChapterAutosave()"
                    :placeholder="t('studioMarkupPlaceholder')"></textarea>
                </label>
                <label v-else>{{ t(initialBodyLabel(selected.kind)??'studioBodyLabel') }}
                  <textarea v-model="form.body" rows="14" maxlength="100000"></textarea>
                </label>
                <CategoryPresetEditor v-if="selected.kind === 'category'" v-model="categoryPresets" />
                <TipLinksEditor v-if="selected.kind === 'tip'"
                  v-model:tags="tipTags" v-model:related-tip-ids="tipRelatedTipIds"
                  :selected-id="selected.id" :nodes="nodes">
                  <template #sections>
                    <section v-if="selectedSeriesId" class="tip-section-list">
                      <div class="section-header">
                        <h3>{{ t('tipSections') }}</h3>
                        <NuxtLink class="inline-action" :to="adminCreatePath(selectedSeriesId,'tipSection',selected.id)">{{ t('tipSectionAdd') }}</NuxtLink>
                      </div>
                      <p v-if="!currentTipSections.length" class="note">{{ t('studioEmpty') }}</p>
                      <ol v-else>
                        <li v-for="section in currentTipSections" :key="section.id">
                          <NuxtLink :to="adminEditPath(selectedSeriesId,'tipSection',section.id)">{{ section.draft.title }}</NuxtLink>
                          <span class="note">{{ !section.published ? t('studioUnpublished') : section.isPublic ? t('studioPublishedState') : t('studioPrivateState') }}</span>
                        </li>
                      </ol>
                    </section>
                  </template>
                </TipLinksEditor>
                <AuthorReferencePanel v-if="['chapter','tip','word','event'].includes(selected.kind)"
                  :selected-id="selected.id" :nodes="nodes" />
                <LanguageStructureEditor v-if="selected.kind === 'language'"
                  v-model:characters="languageCharacters" v-model:word-classes="languageWordClasses" />
                <section v-if="selected.kind==='language' && selectedSeriesId" class="language-grammar-list">
                  <div class="section-header">
                    <h3>{{ t('readerKindGrammar') }}</h3>
                    <NuxtLink class="inline-action" :to="adminCreatePath(selectedSeriesId,'grammar',selected.id)">{{ t('languageGrammarAdd') }}</NuxtLink>
                  </div>
                  <p v-if="!currentLanguageGrammar.length" class="note">{{ t('studioEmpty') }}</p>
                  <ol v-else>
                    <li v-for="grammar in currentLanguageGrammar" :key="grammar.id">
                      <NuxtLink :to="adminEditPath(selectedSeriesId,'grammar',grammar.id)">{{ grammar.draft.title }}</NuxtLink>
                      <span class="note">{{ !grammar.published ? t('studioUnpublished') : grammar.isPublic ? t('studioPublishedState') : t('studioPrivateState') }}</span>
                    </li>
                  </ol>
                </section>
                <WordMeaningsEditor v-if="selected.kind === 'word'" v-model="wordMeanings"
                  :languages="activeWordLanguages" :words="activeWordReferences" :word-classes="activeWordClasses" />
                <div class="action-row">
                  <button class="inline-action action-primary" type="submit" :disabled="busy || autosavingChapter">{{ t('studioSaveDraft') }}</button>
                  <NuxtLink v-if="chapterPreviewPath" class="inline-action" :to="chapterPreviewPath"
                    :aria-disabled="busy || autosavingChapter || composingBody ? 'true' : undefined">{{ t('studioDraftPreview') }}</NuxtLink>
                </div>
              </form>
              <div v-if="selected.kind === 'tip' && movableCategories.length > 1" class="move-category-controls">
                <label>{{ t('studioCategoryTarget') }}
                  <select v-model="moveCategoryTarget" :disabled="busy">
                    <option v-for="category in movableCategories" :key="category.id" :value="category.id">{{ category.draft.title }}</option>
                  </select>
                </label>
                <button class="inline-action" type="button"
                  :disabled="busy || editorDirty || moveCategoryTarget === selected.parentId"
                  @click="moveTipCategory">{{ t('studioMoveCategory') }}</button>
                <p v-if="editorDirty" class="note">{{ t('studioMoveSaveFirst') }}</p>
              </div>
              <hr />
              <section class="publication-editor" :aria-label="t('studioPublicationSettings')">
                <h3>{{ t('studioPublicationSettings') }}</h3>
                <p class="note">{{ t('studioPublicationNote') }}</p>
                <p class="publication-effective-status" role="status">{{ publicationStatus }}</p>
                <p class="note">{{ t('pubSelfLabel') }}{{ selected.isPublic ? t('pubPublic') : t('pubPrivate') }} ／ {{ t('pubSnapshotLabel') }}{{ selected.published ? t('pubYes') : t('pubNo') }}</p>
                <p class="note">{{ t('pubDateLabel') }}{{ selected.publicSince === null ? t('pubUnset') : formatJstDisplay(selected.publicSince, language) }}</p>
                <div class="action-row">
                  <button v-if="individualPublicationActions(selected).snapshot" type="button" class="inline-action action-primary" :disabled="busy||autosavingChapter"
                    @click="updateOwnPublication('snapshot')">{{ t(snapshotActionLabel(selected)) }}</button>
                  <button v-if="individualPublicationActions(selected).visibility" type="button" class="inline-action" :class="{'action-primary': !selected.isPublic && !individualPublicationActions(selected).snapshot}" :disabled="busy||autosavingChapter"
                    @click="updateOwnPublication('visibility')">{{ t(visibilityActionMessages(selected,!selected.isPublic).label) }}</button>
                </div>
                <label>{{ t('studioPublicStartDate') }} — {{ t('pubJstZoneNote') }}
                  <input ref="publicStartField" v-model="publicStartInput" type="datetime-local" :disabled="busy||!selected.published"
                    :aria-invalid="publicStartError?'true':undefined" :aria-describedby="publicStartError?publicStartErrorId:undefined" @input="publicStartError=false" />
                </label>
                <p v-if="publicStartError" :id="publicStartErrorId" class="error-text" role="alert">{{ t('studioPublicationDateFormat') }}</p>
                <button type="button" class="inline-action" :disabled="busy||!selected.published"
                  @click="updateOwnPublication('date')">{{ t('studioSetDate') }}</button>
              </section>
              <div v-if="canSoftDeleteOwnState(selected)" class="action-row">
                <button class="inline-action action-danger" type="button" :disabled="busy || autosavingChapter"
                  @click="softDeleteSelected"><i class="bi bi-trash" aria-hidden="true" />{{ t('studioSoftDelete') }}</button>
              </div>
              <template v-if="!canonicalMode || selected.kind !== 'chapter'">
                <hr />
                <h3>{{ t('studioDraftPreview') }}</h3>
                <RichContent :source="form.body" :pages="selected.kind === 'chapter' ? chapterPages : undefined" />
              </template>
            </template>
            <div v-else>
              <h2>{{ selectedSeries ? t('studioChooseItem') : t('searchSelectSeries') }}</h2>
              <p class="note">{{ selectedSeries ? t('studioChooseItem') : t('searchChooseSeries') }}</p>
            </div>
          </section>
        </div>
      </template>
    </ReaderPanel>
  </div>
</template>

<style scoped>
.tip-preset-preview,.tip-section-list,.language-grammar-list { margin-block:1rem; }
.tip-preset-list,.tip-section-list ol,.language-grammar-list ol { padding-inline-start:1.5rem; }
.tip-preset-list li,.tip-section-list li,.language-grammar-list li { margin-block:.5rem; overflow-wrap:anywhere; }
.preset-template-text { white-space:pre-wrap; margin-block:.25rem .75rem; }
.tip-section-list .section-header,.language-grammar-list .section-header { flex-wrap:wrap; }
.tip-section-list li .note,.language-grammar-list li .note { margin-inline-start:.5rem; }
.studio-title, .section-header { display:flex;justify-content:space-between;align-items:center;gap:1rem; }
.studio-title { margin-bottom:1rem; }
.studio-title h1 { margin:.25rem 0; }
.studio-grid { display:grid;grid-template-columns:minmax(210px,300px) minmax(0,1fr);gap:1rem;margin-top:1.5rem; }
.studio-sidebar, .studio-editor { padding:1rem;background:var(--color-background-soft);border:1px solid var(--color-border-base);border-radius:var(--radius-panel);min-width:0; }
.section-header h2 { margin:0; font-size:1.1rem; }
.filter-row { display:flex;flex-wrap:wrap;gap:.3rem;margin:1rem 0; }
.filter-row button { font-size:12px; }
.filter-row button[aria-pressed="true"],.node-button[aria-pressed="true"] { background:#005f7f; color:#fff; }
.node-list { list-style:none;padding:0;max-height:70vh;overflow:auto; }
.node-button { width:100%;text-align:left;padding:7px 10px;background:transparent;border:0;color:var(--color-text-base);overflow-wrap:anywhere; }
.node-button:hover { background:#35464c; }
.studio-sidebar > button { margin:.3rem .3rem .3rem 0; }
.studio-editor h2 { overflow-wrap:anywhere; }
label { display:block;margin:1rem 0;font-weight:650; }
input,select,textarea { display:block;width:100%;margin-top:.45rem;padding:.6rem .7rem;background:var(--color-background-input);color:var(--color-text-base);border:1px solid var(--color-border-base);border-radius:var(--radius-input); }
textarea { min-height:6rem;resize:vertical;line-height:1.7; }
/* Author manuscript only: a readable horizontal writing measure with ample room
 * for Japanese prose. Keep the inherited stone palette and leave the other
 * structured editors' input geometry unchanged. These are trial UX values. */
textarea.manuscript-body {
  width: 100%;
  max-width: 72ch;
  min-height: clamp(24rem, 58vh, 46rem);
  line-height: 1.95;
  font-weight: 400; /* override bold label weight for the editable prose itself */
  padding: clamp(.8rem, 1.4vw, 1.1rem);
  overflow-wrap: anywhere;
}
.create-visibility-option { display:flex;align-items:center;gap:.6rem; }
.create-visibility-option input { display:inline-block;width:auto;margin:0; }
.action-row { display:flex;flex-wrap:wrap;gap:.6rem;margin:1rem 0; }
.manuscript-toolbar { display:flex;flex-wrap:wrap;gap:.4rem;margin:1rem 0 .4rem;align-items:center; }
.page-controls { display:flex;flex-wrap:wrap;gap:.35rem;align-items:end; }
.page-controls select { margin-top:.2rem;min-width:5rem; }
.status-success { color:#bfffd4; }
hr { border:0;border-top:1px solid var(--color-border-base);margin:1.5rem 0; }
@media (max-width:900px) { .studio-grid { grid-template-columns:minmax(0,1fr); } .studio-title{align-items:flex-start;flex-direction:column;} }
.spelling-warnings { color:#ffe2a9;margin:.25rem 0 1rem; }
</style>

<style scoped>
.studio-grid:has(> .studio-editor:only-child) { grid-template-columns: minmax(0,1fr); }
</style>
