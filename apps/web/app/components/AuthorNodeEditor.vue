<script setup lang="ts">
import { snapshotActionLabel, snapshotActionMessages, visibilityActionMessages, individualPublicationActions, publicationTargetParents } from '~/utils/publication-action';
import { useId } from 'vue';
import TipSectionDrafts from '~/components/TipSectionDrafts.vue';
import { matchesPublication, publicationSuccess, planPublication, savedSchedule, type PublicationResult } from '~/utils/publication-update';
import { formatJstDisplay,formatJstSeconds,parseJstLocalDateTime } from '~/utils/jst-publication-time';
import { authorPublicationStatus, publicationTone, useAuthorPublicationClock } from '~/utils/author-publication-status';
import { useWordInput } from '~/composables/useWordInput';
import { hasIndependentBody, isKind, type AdminEditorNode, type AdminEditorTarget, type AdminEditorRead, type Content } from '@eternalia/contracts';
import { draftComparisonText } from '~/utils/editor-draft-comparison';
import { localizeMutationError } from '~/utils/api-error-localization';
import { localizeSpellingWarning } from '~/utils/spelling-warning-localization';
const { t, language } = useUiLocale();
const { confirm: showConfirmation, current: dialog, resolve: resolveDialog } = useAppDialog();
const studioRoute = useRoute();
const { current:editorOrigin,advance:advanceEditor,rememberFromEditor,resumeCaller }=useEditorReturn();
// Nuxt keeps the outgoing page mounted until the incoming Suspense resolves.
// Once the actual router commits a different path, that outgoing editor must
// no longer expose inputs or actions for the previous canonical target.
const router = useRouter();
const editorRoutePath = studioRoute.path;
const editorRouteActive = computed(() => router.currentRoute.value.path === editorRoutePath);
import type { ReaderKind } from '~/types/reader';
import { adminCreatePath, adminEditPath, adminGridPath, adminChapterPreviewPath } from '~/utils/admin-node-route';
import { useCreatedWordBuffer, useDuplicateWordHandoff, type DuplicateWordSource, type DuplicateWordHandoff, type DuplicateWordFailure } from '~/composables/useDuplicateWordHandoff';
import { canonicalCreateAdmission } from '~/utils/canonical-create-admission';
import TimelineYearEditor from '~/components/TimelineYearEditor.vue';
import TipLinksEditor from '~/components/TipLinksEditor.vue';
import CategoryPresetEditor from '~/components/CategoryPresetEditor.vue';
const props = defineProps<{
  canonicalTarget?: { seriesId:string; nodeId:string; kind:ReaderKind };
  canonicalCreate?: { seriesId:string|null; parentId:string|null; kind:string };
}>();
const duplicateHandoff = useDuplicateWordHandoff();
import { parseRelativeYear, parseLanguageWordClasses, parseWordMeanings, diagnoseWordSpelling, diagnosePhonotactics, appendDuplicateWordMeaning, canSoftDeleteOwnState, pagesForChapter, joinChapterPages, type WordMeaning } from '@eternalia/contracts';
import ChapterManuscriptEditor from './ChapterManuscriptEditor.vue';
import { chapterRecoveryKey, chapterRecoveryMatches, isAutosaveRevisionConflict, parseChapterRecovery, chapterPreviewHandoffKey, type ChapterRecovery, type ChapterPreviewHandoff } from '~/utils/chapter-autosave';

interface AuthState { configured: boolean; authenticated: boolean }
const { data: auth, pending: authPending, refresh: refreshAuth } =
  await useFetch<AuthState>('/api/auth/me');
const { data: menuAuth } = useNuxtData<AuthState>('eternalia-author-menu-auth');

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
type Filter = 'stories' | 'tips' | 'dictionaries' | 'timeline';

const nodes = ref<AdminEditorNode[]>([]);
function isEditable(node: AdminEditorNode|undefined): node is AdminEditorTarget {
  return node?.editable===true && (!hasIndependentBody(node.kind) || typeof node.draft.body==='string');
}
const selectedId = ref<string | null>(null);
const selectedSeriesId = ref<string | null>(null);
const selected = computed(() => {
  const node=nodes.value.find(n=>n.id===selectedId.value);
  return isEditable(node)?node:null;
});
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
function toneFor(node:AdminEditorNode) {
  return publicationTone(authorPublicationStatus(node,byId.value,authorityNow.value).label);
}
function statusFor(node: AdminEditorNode, includeTiming=true) {
  const state = authorPublicationStatus<AdminEditorNode>(node, byId.value, authorityNow.value);
  if (state.label === 'pubAncestorPrivate') {
    return t(state.label) + '：' + kinds.value[state.ancestor.kind] + ' ' + (state.ancestor.published?.value.title ?? state.ancestor.draft.title);
  }
  if(!includeTiming)return t(state.label);
  if(state.label==='pubVisible' && node.live && node.publicSince!==null && authorityNow.value!==null && node.publicSince>authorityNow.value)
    return t('pubVisible')+(language.value==='en'?' - Next edition ':' - 次稿予約 ')+formatJstSeconds(node.publicSince)+' JST';
  return state.label === 'pubPending' ? t(state.label)+' '+formatJstSeconds(state.startsAt)+' JST' : t(state.label);
}
const publicationStatus = computed(() => selected.value ? statusFor(selected.value,false) : '');
// Publication settings belong to the individual editor, not exclusively to
// the batch publication page. They must not change the unsaved draft buffer.
const publicStartInput=ref('');
const publicStartField=ref<{focus:()=>void}|null>(null);
const publicStartError=ref(false);
const publicStartErrorId=useId();
const publicStartKey = ref(0);
const dateDirty = computed(() => !!selected.value &&
  (publicStartError.value || publicStartInput.value !== savedSchedule(selected.value)));
function resetDate() {
  publicStartError.value=false;
  publicStartInput.value=selected.value ? savedSchedule(selected.value) : '';
  publicStartKey.value++;
}
watch(() => selected.value?.id, resetDate, {immediate:true});
const publicationWords=(ja:string,en:string)=>language.value==='en'?en:ja;
const previousDate=computed(()=>{
  const item=selected.value, now=authorityNow.value;
  if(!item?.published || item.publicSince===null || now===null)return null;
  return item.publicSince>now ? item.live?.since??null : item.publicSince;
});
function validReservation(){
  const at=parseJstLocalDateTime(publicStartInput.value);
  const now=authorityNow.value;
  return at!==null && now!==null && at>now && !publicStartError.value;
}
const canReserve=computed(validReservation);
const privateWord=computed(()=>selected.value?.kind==='word' && !selected.value?.isPublic);
const publishLabel=computed(()=>publicationWords('今すぐ公開','Publish now'));
const reserveLabel=computed(()=>publicationWords('公開予約','Schedule publication'));
const canPublishNow=computed(()=>!publicStartError.value&&(!dateDirty.value||!publicStartInput.value));
function changeDateError(invalid:boolean){publicStartError.value=invalid;statusText.value='';}
const busy = ref(false);
const errorText = ref('');
const statusText = ref('');
const form = reactive<{ title:string; body:string; details:Record<string,string> }>({
  title:'',body:'',details:{},
});
// Preserve optimistic concurrency for tab recovery and failed handoffs.
const recoveredDraftRevision = ref<number | null>(null);
// Client-only edits made after POST started belong to the newly created word,
// not to a subsequent create request or the server's saved revision.
const createdWordBuffer=useCreatedWordBuffer();
const bufferedWordPath=computed(()=>{
  const draft=createdWordBuffer.value;
  return draft ? adminEditPath(draft.seriesId,'word',draft.id) : null;
});
const finalizingWordNavigation=ref(false);
const composingBody = ref(false);
const autosavingChapter = ref(false);
const autosaveStatus = ref<'idle'|'pending'|'saved'|'failed'|'conflict'>('idle');
const autosaveConfirmedAt = ref<number|null>(null);
const chapterOverflow = ref(false);
const chapterRecovery = ref<ChapterRecovery | null>(null);
const chapterPreviewHandoff = useState<ChapterPreviewHandoff | null>(chapterPreviewHandoffKey, () => null);
const chapterPreviewPath = computed(() => props.canonicalTarget?.kind === 'chapter' && selected.value?.id === props.canonicalTarget.nodeId
  ? adminChapterPreviewPath(props.canonicalTarget.seriesId, selected.value.id) : null);
let autosaveTimer: ReturnType<typeof setTimeout> | null = null;
let autosaveConflict = false;
const manualConflict=ref<'rejected'|'recovered'|null>(null);
const hasDraftConflict=computed(()=>manualConflict.value!==null || autosaveStatus.value==='conflict');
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
  chapterOverflow.value=false;
  if (chapterRecovery.value?.nodeId === nodeId) chapterRecovery.value = null;
}
function persistChapterRecovery() {
  const node = selected.value;
  if (typeof sessionStorage === 'undefined' || !auth.value?.authenticated || node?.kind !== 'chapter') return;
  // Leave the outstanding chapter candidate untouched. The tab recovery
  // composable captures subsequent edits independently until it is resolved.
  if (!editorDirty.value || chapterRecovery.value?.nodeId === node.id) return;
  const previous = recoveryFromTab(node.id);
  const state: ChapterRecovery = {
    version: 1, nodeId: node.id,
    baseRevision: autosaveConflict && previous ? previous.baseRevision : node.revision,
    savedAt: Date.now(), title: form.title,
    pages: [...chapterPages.value], details: { ...form.details },
  };
  try {
    sessionStorage.setItem(chapterRecoveryKey(node.id), JSON.stringify(state));
    chapterOverflow.value=false;
  } catch {
    chapterOverflow.value=true;
    try { sessionStorage.removeItem(chapterRecoveryKey(node.id)); } catch { /* report via recovery notice */ }
  }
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
async function restoreChapterRecovery() {
  const recovery = chapterRecovery.value;
  const node = selected.value;
  if (!recovery || !node || node.kind !== 'chapter' || node.id !== recovery.nodeId) return;
  if (busy.value || autosavingChapter.value) return;
  cancelAutosaveTimer();
  if (editorDirty.value && !await showConfirmation(t('studioUnsavedDiscard'), undefined, 'discard')) {
    scheduleChapterAutosave();
    return;
  }
  if (chapterRecovery.value !== recovery || selected.value?.id !== node.id ||
      busy.value || autosavingChapter.value) return;
  autosaveConflict = false;
  form.title = recovery.title;
  form.details = { ...recovery.details };
  chapterPages.value = [...recovery.pages];
  selectedPage.value = 0;
  chapterRecovery.value = null;
  // Never silently overwrite a newer server draft with recovered tab data.
  if (recovery.baseRevision !== selected.value.revision) {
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
  const nodeId = node.id;
  const content = {
    title: form.title, body: joinChapterPages(chapterPages.value),
    pages: [...chapterPages.value], details: { ...form.details },
  };
  persistChapterRecovery();
  autosavingChapter.value = true;
  statusText.value = '';
  autosaveStatus.value = 'pending';
  let success = false;
  try {
    await $fetch('/api/admin/nodes/' + nodeId, {
      method: 'PATCH', body: { expectedRevision: node.revision, content },
    });
    // A successful PATCH without readback is not proof of the current revision.
    if (!await load(saved=>saved.id===nodeId && saved.revision===node.revision+1)) {
      throw new Error('post-save-readback-failed');
    }
    success = true;
    if (selected.value?.id === nodeId && !editorDirty.value) {
      if (!chapterRecovery.value) clearChapterRecovery(nodeId);
      autosaveConfirmedAt.value = authorityNow.value;
      autosaveStatus.value = 'saved';
    }
  } catch (error: unknown) {
    autosaveStatus.value = autosaveConflict || isAutosaveRevisionConflict(error) ? 'conflict' : 'failed';
    if (autosaveStatus.value === 'conflict') autosaveConflict = true;
    // Autosave failure is presented once, in the chapter's recovery status.
  } finally {
    autosavingChapter.value = false;
    if (success && selected.value?.id === nodeId && editorDirty.value) scheduleChapterAutosave();
  }
}
function retryChapterAutosave() {
  if (!autosaveConflict && autosaveStatus.value === 'failed') scheduleChapterAutosave(0);
}
const chapterPages = ref<string[]>(['']);
const selectedPage = ref(0);
const manuscript = ref<InstanceType<typeof ChapterManuscriptEditor> | null>(null);
const returningSelection = shallowRef<ChapterPreviewHandoff['selection']>(null);
watch([manuscript, returningSelection], ([editor, selection]) => {
  if (editor && selection) {
    editor.restoreSelection(selection);
    returningSelection.value = null;
  }
}, { flush: 'post' });
const chapterBodyLength = computed(() => joinChapterPages(chapterPages.value).length);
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
const languageStructureField = ref<{ validateRequiredFields: () => Promise<boolean> } | null>(null);
const wordMeaningsField = ref<{ validatePartOfSpeech: () => Promise<boolean>; validateOrigins: () => Promise<boolean> } | null>(null);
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
const createdDraftPath = ref('');
const createParentId = ref<string | null>(null);
const createKind = ref<ReaderKind>('series');
const creatingStructuredDraft = computed(() => busy.value && createKind.value !== 'word');
const createTitle = ref('');
const titleField = ref<HTMLInputElement|null>(null);
const titleErrorId = useId();
const titleValidationRequested = ref(false);
const titleKeys = {
  series:'studioSeriesName', volume:'studioVolumeTitle', part:'studioPartTitle', chapter:'studioChapterTitle',
  category:'studioCategoryName', tip:'readerSettingName', tipSection:'presetName',
  language:'studioLanguageName', word:'studioWordSpelling', grammar:'studioGrammarName',
  periodization:'studioPeriodName', event:'studioEventName',
} as const satisfies Record<ReaderKind,string>;
const titleLabel = computed(() => {
  const kind = createOpen.value ? createKind.value : selected.value?.kind;
  return kind ? t(titleKeys[kind]) : '';
});
const titleProblem = computed(() => {
  const value = createOpen.value ? createTitle.value : form.title;
  return !value.trim() ? 'required' : null;
});
const titleError = computed(() => !titleValidationRequested.value || !titleProblem.value ? '' :
  t('studioRequiredField').replace('{field}',titleLabel.value));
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
const createCharacters = ref('[]');
const createClasses = ref('[]');
function initialBodyLabel(kind:ReaderKind):'studioOverviewLabel'|'studioSynopsisLabel'|'studioGrammarExplanationLabel'|'sectionBody'|null {
  switch(kind){
    case 'series': case 'volume': case 'language': case 'tip': case 'periodization': case 'event': return 'studioOverviewLabel';
    case 'part': return 'studioSynopsisLabel';
    case 'grammar': return 'studioGrammarExplanationLabel';
    case 'tipSection': return 'sectionBody';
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
const createMeanings = ref('[]');
const newSenses = computed(() => JSON.parse(createMeanings.value) as WordMeaning[]);
function meaningfulRows(raw: string) {
  // One untouched starter row is the shortcut for creating a spelling without a meaning.
  const rows = JSON.parse(raw) as WordMeaning[];
  const first = rows[0];
  return rows.length===1 && first && !first.partOfSpeechId && !first.definition.trim() && !first.etymologies.length ? '[]' : raw;
}
const creatingWord = computed(()=>createOpen.value && createKind.value==='word');
const {characters:wordCharacters, origins:originChoices, rulesFailed, originsFailed, retryRules, retryOrigins} = useWordInput(
  computed(()=>creatingWord.value && selectedSeriesId.value && createParentId.value
    ? {seriesId:selectedSeriesId.value,languageId:createParentId.value} : null),
  computed(()=>!!createTitle.value.trim()),
  computed(()=>newSenses.value.some(m=>m.etymologies.length>0)),
);
const editorDirty = computed(() => {
  const draft = selected.value?.draft;
  if (!draft) return false;
  const currentDetails = form.details;
  const originalDetails = draft.details ?? {};
  const detailKeys = new Set([...Object.keys(currentDetails), ...Object.keys(originalDetails)]);
  const bodyDirty = selected.value?.kind === 'chapter'
    ? JSON.stringify(chapterPages.value) !== JSON.stringify(pagesForChapter(draft))
    : form.body !== (draft.body ?? '');
  // Saving trims the title. Do not schedule another chapter save for the same persisted value.
  const title = selected.value?.kind === 'chapter' ? form.title.trim() : form.title;
  return title !== draft.title || bodyDirty ||
    [...detailKeys].some(key => (currentDetails[key] ?? '') !== (originalDetails[key] ?? ''));
});
const creationDirty = computed(() => createOpen.value &&
  (createTitle.value.trim().length > 0 ||
    (!!createBodyLabel.value && createBody.value.length > 0) ||
    (timelineYearKey(createKind.value)!==null && createTimelineYear.value.length>0) ||
    (createKind.value === 'category' && createCategoryPresets.value !== '[]') ||
    (createKind.value === 'language' && (createUsagePeriod.value.length > 0 || createCharacters.value !== '[]' || createClasses.value !== '[]')) ||
    (createKind.value === 'chapter' && chapterBodyLength.value > 0) ||
    (createKind.value === 'tip' && (createTipTags.value !== '[]' || createTipRelatedIds.value !== '[]')) ||
    (createKind.value === 'word' &&
    (!createWordIsPublic.value || meaningfulRows(createMeanings.value) !== '[]'))));
const confirmRecovery=useRecoveryConfirmation();
const recovery = useAuthorRecovery(() => {
  if(createOpen.value) {
    if(!creationDirty.value && !createTitle.value && !(createKind.value==='word' && newSenses.value.some(m=>m.definition.length>0)))return null;
    return {create:true as const,title:createTitle.value,body:createBody.value,year:createTimelineYear.value,
      usage:createUsagePeriod.value,characters:createCharacters.value,classes:createClasses.value,
      presets:createCategoryPresets.value,tags:createTipTags.value,related:createTipRelatedIds.value,
      meanings:createMeanings.value,visible:createWordIsPublic.value,pages:chapterPages.value};
  }
  const node=selected.value;
  if(!node)return null;
  const content=editorDirty.value && (node.kind!=='chapter' || chapterOverflow.value || chapterRecovery.value?.nodeId===node.id)
    ? {title:form.title,body:form.body,details:form.details,pages:node.kind==='chapter'?chapterPages.value:null} : null;
  if(!content && !dateDirty.value)return null;
  return {create:false as const,base:recoveredDraftRevision.value??node.revision,content,date:dateDirty.value?publicStartInput.value:null,invalid:publicStartError.value};
}, async input=>{
  if(input.create && createOpen.value) {
    createTitle.value=input.title; createBody.value=input.body; createTimelineYear.value=input.year;
    createUsagePeriod.value=input.usage; createCharacters.value=input.characters; createClasses.value=input.classes;
    createCategoryPresets.value=input.presets; createTipTags.value=input.tags; createTipRelatedIds.value=input.related;
    createMeanings.value=input.meanings; createWordIsPublic.value=input.visible; chapterPages.value=input.pages;
    createGeneration.value++;
  } else if(!input.create && selected.value) {
    if(!await confirmRecovery(input.base,selected.value.revision))return false;
    if(input.content){
      form.title=input.content.title;form.body=input.content.body;form.details=input.content.details;
      if(input.content.pages){
        chapterPages.value=input.content.pages;selectedPage.value=0;
        chapterOverflow.value=true;
        if(input.base!==selected.value.revision){autosaveConflict=true;autosaveStatus.value='conflict';}
      } else if(input.base!==selected.value.revision){
        // Consent to restore old input is not consent to replace a newer draft.
        recoveredDraftRevision.value=input.base;
        manualConflict.value='recovered';
      }
    }
    if(input.date!==null){publicStartInput.value=input.date;publicStartError.value=input.invalid;}
  }
});
const guardedRecovery = {
  ...recovery,
  async restore() {
    if (busy.value || autosavingChapter.value) return;
    cancelAutosaveTimer();
    try { await recovery.restore(); }
    finally { scheduleChapterAutosave(); }
  },
};
const sectionDrafts=ref<InstanceType<typeof TipSectionDrafts>>();
function refreshSection(section:AdminEditorNode) {
  if(!['tipSection','grammar'].includes(section.kind)||section.parentId!==selected.value?.id)return;
  nodes.value=[...nodes.value.filter(node=>node.id!==section.id),section];
}
function refreshChildren(items:AdminEditorNode[]){
  const owner=selected.value;
  if(!owner)return;
  const kind=owner.kind==='tip'?'tipSection':'grammar';
  nodes.value=[...nodes.value.filter(n=>n.kind!==kind||n.parentId!==owner.id),
    ...items.filter(n=>n.kind===kind&&n.parentId===owner.id)];
}
const hasUnsavedChanges = computed(() => !!createdWordBuffer.value || editorDirty.value || creationDirty.value || dateDirty.value ||
  !!sectionDrafts.value?.dirty || !!sectionDrafts.value?.working);
async function confirmDiscard(): Promise<boolean> {
  if (sectionDrafts.value?.working) return false;
  if (!hasUnsavedChanges.value) return true;
  // An autosave must not commit the very changes the author is deciding to discard.
  const pending = autosaveTimer !== null;
  if (pending) cancelAutosaveTimer();
  const discard = await showConfirmation(t('studioUnsavedDiscard'), undefined, 'discard');
  if (!discard && pending) scheduleChapterAutosave();
  return discard;
}
function restoreEditor() {
  manualConflict.value = null;
  titleValidationRequested.value = false;
  recoveredDraftRevision.value = null;
  form.title = selected.value?.draft.title ?? '';
  form.body = selected.value?.draft.body ?? '';
  chapterPages.value = selected.value?.kind === 'chapter'
    ? pagesForChapter(selected.value.draft) : [''];
  selectedPage.value = 0;
  form.details = { ...(selected.value?.draft.details ?? {}) };
  showRecoveryIfPresent();
}
async function cancelCreate() {
  if (busy.value) return;
  if (creationDirty.value && !await showConfirmation(t('studioNewItemDiscard'), undefined, 'discard')) return;
  createOpen.value = false;
  createTitle.value = '';
  createTimelineYear.value = '';
  createBody.value = '';
  createUsagePeriod.value = '';
  createMeanings.value = '[]';
  createCategoryPresets.value = '[]';
  createTipTags.value = '[]';
  createTipRelatedIds.value = '[]';
  if (props.canonicalCreate) {
    const { seriesId, parentId } = props.canonicalCreate;
    if(editorOrigin.value) { await navigateTo(editorOrigin.value.source); return; }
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
    seriesId: target.seriesId, nodeId: node.id, page: selectedPage.value, selection: manuscript.value?.selection(),
    input: editorDirty.value ? {
      title: form.title, pages: [...chapterPages.value], details: { ...form.details },
      baseRevision: autosaveConflict ? recoveryFromTab(node.id)?.baseRevision ?? node.revision : node.revision,
      conflicted: autosaveConflict,
    } : null,
  };
  return true;
}
function restoreChapterPreview(target: AdminEditorTarget, seriesId: string) {
  const pending = chapterPreviewHandoff.value;
  if (!pending || pending.seriesId !== seriesId || pending.nodeId !== target.id) return;
  chapterPreviewHandoff.value = null;
  if (pending.input) {
    form.title = pending.input.title;
    chapterPages.value = [...pending.input.pages];
    form.details = { ...pending.input.details };
    if (chapterRecovery.value && chapterRecoveryMatches(chapterRecovery.value, pending.input))
      chapterRecovery.value = null;
    autosaveConflict = pending.input.conflicted || pending.input.baseRevision !== target.revision;
    autosaveStatus.value = autosaveConflict ? 'conflict' : 'idle';
  }
  selectedPage.value = Math.min(pending.page, chapterPages.value.length - 1);
  if (selectedPage.value === pending.page) returningSelection.value = pending.selection;
}
const addTipPath=computed(()=>{
  const item=selected.value;
  const parent=item?.kind==='category'?item.id:item?.kind==='tip'?item.parentId:null;
  return parent && selectedSeriesId.value ? adminCreatePath(selectedSeriesId.value,'tip',parent) : null;
});
async function confirmEditorDeparture(path:string) {
  if (path===bufferedWordPath.value) return true;
  if (!await confirmDiscard()) return false;
  if (path===addTipPath.value) rememberFromEditor(path);
  recovery.leave();
  sectionDrafts.value?.discardBackup();
  createdWordBuffer.value=null;
  return true;
}
onBeforeRouteLeave(async (to, from) => {
  if (chapterPreviewPath.value && to.path === chapterPreviewPath.value) {
    if (dateDirty.value && !await showConfirmation(t('pubDateDiscardConfirm'), undefined, 'discard')) return false;
    return handoffToChapterPreview();
  }
  if (isHandoffNavigation(to.path, from.path)) return !dateDirty.value || await showConfirmation(t('pubDateDiscardConfirm'), undefined, 'discard');
  if (!await confirmEditorDeparture(to.path)) return false;
  cancelAutosaveTimer();
  if (selected.value?.kind === 'chapter' && !chapterRecovery.value) clearChapterRecovery(selected.value.id);
});
// A reused route record can change the canonical target without a leave
// event. Query-only changes do not affect the canonical editor identity.
onBeforeRouteUpdate(async (to, from) => {
  if (isHandoffNavigation(to.path, from.path)) return !dateDirty.value || await showConfirmation(t('pubDateDiscardConfirm'), undefined, 'discard');
  if (to.path === from.path) return;
  if (!await confirmEditorDeparture(to.path)) return false;
  cancelAutosaveTimer();
  if (selected.value?.kind === 'chapter' && !chapterRecovery.value) clearChapterRecovery(selected.value.id);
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

const byId = computed(() => new Map(nodes.value.map(node => [node.id,node])));
const createSettingParent = computed(() => createParentId.value ? byId.value.get(createParentId.value) : undefined);
// The canonical route already determines the series and kind. Only display
// domain-specific ancestors needed to identify the item; the series belongs
// to the surrounding page context. Existing section/event fields own theirs.
function contextParents(kind: ReaderKind, parentId: string | null): AdminEditorNode[] {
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
const timelinePeriods=computed(()=>nodes.value.filter(n=>n.kind==='periodization'&&n.parentId===selectedSeriesId.value));
const timelineBase=computed(()=>timelinePeriods.value.find(n=>n.draft.details.timelineBase==='true'));
const createFixedBase=computed(()=>createKind.value==='periodization'&&timelinePeriods.value.length===0);
const editFixedBase=computed(()=>selected.value?.kind==='periodization'&&selected.value.draft.details.timelineBase==='true');
const createBaseTitle=computed(()=>createFixedBase.value?createTitle.value:timelineBase.value?.draft.title);
const editBaseTitle=computed(()=>editFixedBase.value?form.title:timelineBase.value?.draft.title);
function owningSeriesId(nodeId: string | null, context:ReadonlyMap<string,AdminEditorNode>=byId.value): string | null {
  const visited = new Set<string>();
  let node = nodeId ? context.get(nodeId) : undefined;
  while (node && !visited.has(node.id)) {
    visited.add(node.id);
    if (node.kind === 'series') return node.id;
    node = node.parentId ? context.get(node.parentId) : undefined;
  }
  return null;
}
function areaForKind(kind: ReaderKind): Filter {
  if (kind === 'category' || kind === 'tip' || kind === 'tipSection') return 'tips';
  if (kind === 'language' || kind === 'word' || kind === 'grammar') return 'dictionaries';
  if (kind === 'periodization' || kind === 'event') return 'timeline';
  return 'stories';
}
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
const wordLanguage = computed(() => {
  const id = creatingWord.value ? createParentId.value : selected.value?.parentId;
  return id ? byId.value.get(id) : undefined;
});
const activeWordLanguages = computed(() => {
  if (creatingWord.value) return originChoices.value.filter(n=>n.parentId===selectedSeriesId.value);
  const language = wordLanguage.value;
  return language?.kind === 'language'
    ? nodes.value.filter(node => node.kind === 'language' && node.parentId === language.parentId)
        .map(node => ({id:node.id,title:node.draft.title}))
    : [];
});
const activeWordClasses = computed(() => {
  const language = wordLanguage.value;
  if (language?.kind !== 'language') return [];
  try {
    return parseLanguageWordClasses(language.draft.details.wordClasses ?? '[]')
      .map(entry => ({ id: entry.id, title: entry.name }));
  } catch { return []; }
});
const activeWordReferences = computed(() => {
  const languageIds = new Set(activeWordLanguages.value.map(node => node.id));
  if (creatingWord.value) return originChoices.value.filter(n=>languageIds.has(n.parentId));
  return nodes.value.filter(node => node.kind === 'word' && node.parentId && languageIds.has(node.parentId))
    .map(node => ({id:node.id,title:node.draft.title,parentId:node.parentId}));
});
const spellingWarnings = computed(() => {
  const warnings = creatingWord.value ? diagnosePhonotactics(wordCharacters.value,createTitle.value)
    : selected.value?.kind==='word' ? diagnoseWordSpelling({nodes:nodes.value},selected.value.id,form.title) : [];
  return warnings.map(warning => ({ ...warning, message: localizeSpellingWarning(warning.code, t) }));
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
  } else if (!autosavingChapter.value) {
    cancelAutosaveTimer();
    if (autosaveStatus.value === 'pending') autosaveStatus.value = 'idle';
    if (!chapterRecovery.value) clearChapterRecovery(selected.value.id);
  }
}, { flush: 'post' });


async function readAuthorSnapshot(override?:AdminEditorRead) {
  let read=override;
  if (!read && props.canonicalTarget) {
    const {seriesId,nodeId,kind}=props.canonicalTarget;
    read={mode:'edit',seriesId,kind,id:nodeId};
  }
  if (!read && props.canonicalCreate) {
    // After POST, read the created child, not the old creation context.
    if (selectedId.value && selectedSeriesId.value) read={mode:'edit',seriesId:selectedSeriesId.value,kind:createKind.value,id:selectedId.value};
    else {
      const {seriesId,parentId,kind}=props.canonicalCreate;
      if (seriesId && parentId && isKind(kind)) read={mode:'create',seriesId,kind,id:parentId};
    }
  }
  // Root series creation has no parent or reference choices to retrieve.
  if (!read) return {nodes:[] as AdminEditorNode[],sampled:null};
  const response = await $fetch.raw<AdminEditorNode[]>('/api/admin/editor-context',{query:{...read}});
  if (!Array.isArray(response._data)) throw new Error('Missing author nodes');
  const sampled = Number(response.headers.get('X-Eternalia-Server-Time'));
  return { nodes: response._data, sampled: Number.isSafeInteger(sampled) && sampled > 0 ? sampled : null };
}
type VerifySave = (saved: AdminEditorTarget) => boolean;
async function load(verify?: VerifySave): Promise<boolean> {
  try {
    const snapshot = await readAuthorSnapshot();
    if (isDisposed()) return false;
    // A later writer may have committed after our response. Never pair their
    // revision with this editor's older input, even for a pending autosave.
    if (verify) {
      const saved=snapshot.nodes.find(n=>n.id===selectedId.value);
      if (!isEditable(saved) || !verify(saved)) {
        if (selected.value?.kind==='chapter' && editorDirty.value) {
          autosaveConflict=true;
          autosaveStatus.value='conflict';
        }
        return false;
      }
    }
    nodes.value = snapshot.nodes;
    setServerTime(snapshot.sampled);
    if (!nodes.value.some(n => n.id === selectedId.value && isEditable(n))) selectedId.value = null;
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
      title:createTitle.value,isPublic:createWordIsPublic.value,meanings:createMeanings.value};
  }
  const node = selected.value;
  if (node?.kind !== 'word' || !node.parentId) return null;
  const seriesId = owningSeriesId(node.id);
  if (!seriesId) return null;
  return {kind:'edit',path:studioRoute.path,seriesId,languageId:node.parentId,nodeId:node.id,revision:recoveredDraftRevision.value ?? node.revision,
    title:form.title,details:{...form.details}};
}
function duplicateTarget(error: unknown): string | null {
  const e = error as {statusCode?:number;status?:number;data?:{code?:string;existingWordId?:unknown}} | null;
  return e && (e.statusCode ?? e.status) === 409 && e.data?.code === 'duplicate-spelling' &&
    typeof e.data.existingWordId === 'string' && e.data.existingWordId.length > 0 ? e.data.existingWordId : null;
}
function prepareIncoming(source: DuplicateWordSource): WordMeaning[] {
  const raw = source.kind === 'create' ? meaningfulRows(source.meanings) : source.details.meanings ?? '[]';
  parseWordMeanings(raw);
  // The copied records are new meanings; the original word's IDs, values and
  // published snapshot remain untouched. Preserve all author-entered values.
  return (JSON.parse(raw) as WordMeaning[]).map(meaning => ({...meaning,id:crypto.randomUUID(),
    etymologies:meaning.etymologies.map(origin=>({...origin,id:crypto.randomUUID()}))}));
}
function prepareHandoff(snapshot: AdminEditorNode[], handoff: DuplicateWordHandoff):
  {target:AdminEditorTarget;language:AdminEditorNode;meanings:string} | DuplicateWordFailure {
  const source = handoff.source;
  const language = snapshot.find(n=>n.id===source.languageId && n.kind==='language' && n.parentId===source.seriesId);
  const target = snapshot.find(n=>n.id===handoff.targetId && n.kind==='word' && n.parentId===source.languageId);
  if (!language || !isEditable(target) || (source.kind==='edit' && source.nodeId===target.id) ||
      (target.draft.title.trim()!==source.title.trim() && target.published?.value.title.trim()!==source.title.trim() &&
        !(target.live && target.publicSince!==null && authorityNow.value!==null && target.publicSince>authorityNow.value &&
          target.live.title.trim()===source.title.trim()))) {
    return 'studioWordDuplicateNotFound';
  }
  try {
    const raw = target.draft.details.meanings ?? '[]';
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
function showHandoffSuccess(handoff: DuplicateWordHandoff, prepared: {target:AdminEditorTarget;language:AdminEditorNode;meanings:string}) {
  wordMeanings.value=prepared.meanings;
  statusText.value='';
  const key = handoff.incoming.length===0 ? 'studioWordDuplicateEmptyRedirect'
    : handoff.source.kind==='edit' ? 'studioWordDuplicateRenameRedirect' : 'studioWordDuplicateRedirect';
  errorText.value=t(key)+' '+prepared.language.draft.title+' - '+prepared.target.draft.title;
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
    createMeanings.value=source.meanings;
  } else {
    if (selectedId.value!==source.nodeId || selected.value?.parentId!==source.languageId) return false;
    form.title=source.title;form.details={...source.details};
    recoveredDraftRevision.value=source.revision;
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
    // The original word's pending publication date cannot follow copied meanings.
    const otherDetails=(details:Record<string,string>)=>Object.fromEntries(Object.entries(details).filter(([key])=>key!=='meanings').sort(([a],[b])=>a.localeCompare(b)));
    if (!saved || dateDirty.value || JSON.stringify(otherDetails(source.details))!==JSON.stringify(otherDetails(saved.details))) {
      showHandoffFailure('studioWordDuplicateChanged');return;
    }
  }
  busy.value=true;
  try {
    let incoming:WordMeaning[];
    try { incoming=prepareIncoming(source); } catch { showHandoffFailure('studioWordDuplicateInvalid');return; }
    const targetPath=adminEditPath(source.seriesId,'word',targetId);
    const handoff:DuplicateWordHandoff={source,targetId,targetPath,incoming,phase:'pending'};
    let snapshot:AdminEditorNode[];
    try { const loaded=await readAuthorSnapshot({mode:'edit',seriesId:source.seriesId,kind:'word',id:targetId});snapshot=loaded.nodes; }
    catch { showHandoffFailure('studioWordDuplicateNotFound');return; }
    if ((source.kind==='edit' && dateDirty.value) || JSON.stringify(captureDuplicateSource())!==JSON.stringify(source)) {
      showHandoffFailure('studioWordDuplicateChanged');return;
    }
    const prepared=prepareHandoff(snapshot,handoff);
    if (typeof prepared==='string') { showHandoffFailure(prepared);return; }
    finalizingWordNavigation.value=true;
    duplicateHandoff.value=handoff;
    // Do not close, reset, or mark the source form clean before navigation.
    // Its complete buffer survives until the target has accepted it.
    try {
      advanceEditor(editorRoutePath,targetPath);
      const result=await navigateTo(targetPath,{replace:true});
      if(result===false || (result && typeof result==='object' && 'type' in result)) {
        duplicateHandoff.value=null;showHandoffFailure('studioWordDuplicateNavigationFailed');
      }
    } catch {
      duplicateHandoff.value=null;showHandoffFailure('studioWordDuplicateNavigationFailed');
    }
  } finally { finalizingWordNavigation.value=false; busy.value=false; }
}
async function initializeEditor() {
  createdDraftPath.value = '';

  if (auth.value?.authenticated) {
    const loaded = await load();
    if (props.canonicalTarget) {
      const { seriesId, nodeId, kind } = props.canonicalTarget;
      const handoff=duplicateHandoff.value;
      const receiving=handoff?.phase==='pending' && handoff.targetId===nodeId && handoff.source.seriesId===seriesId && kind==='word';
      if (!loaded) { if(receiving)await returnToHandoffSource('studioWordDuplicateNotFound');return; }
      // Recheck against this editor's own fresh author snapshot.
      const target = byId.value.get(nodeId);
      if (!isEditable(target) || target.kind !== kind || owningSeriesId(nodeId) !== seriesId) {
        if(receiving)await returnToHandoffSource('studioWordDuplicateNotFound');
        else errorText.value = t('readerErrorNotPublic');
        return;
      }
      selectedId.value = nodeId;
      selectedSeriesId.value = seriesId;
      await nextTick();
      if(receiving && handoff) {
        const prepared=prepareHandoff(nodes.value,handoff);
        if(typeof prepared==='string'){await returnToHandoffSource(prepared);return;}
        restoreEditor();showHandoffSuccess(handoff,prepared);duplicateHandoff.value=null;
      } else if(handoff?.phase==='recover') {
        restoreEditor();restoreHandoffSource();
      }
      const buffer=createdWordBuffer.value;
      if (kind==='word' && buffer?.id===target.id && buffer.seriesId===seriesId && buffer.languageId===target.parentId) {
        form.title=buffer.title;
        wordMeanings.value=buffer.meanings;
        // Creation writes revision 1. A later writer must still cause a conflict.
        recoveredDraftRevision.value=1;
        createdWordBuffer.value=null;
        statusText.value=t('studioCreatedWordPending');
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
  }
}
onMounted(async () => {
  await refreshAuth();
  window.addEventListener('beforeunload', beforeUnload);
  if (auth.value?.authenticated) window.addEventListener('online', retryChapterAutosave);
  await initializeEditor();
  await nextTick();
  if(auth.value?.authenticated && editorRouteActive.value && selected.value && addTipPath.value){
    const scroll=resumeCaller();
    if(scroll!==null){
      const link=document.querySelector<HTMLAnchorElement>('.studio-editor .add-category-tip');
      window.scrollTo({top:scroll,behavior:'instant'});
      link?.focus({preventScroll:true});
      link?.scrollIntoView({block:'nearest',behavior:'instant'});
    }
  }
  if(auth.value?.authenticated && (createOpen.value || selected.value))
    await recovery.start(createOpen.value ? 'create:'+createKind.value+':'+(createParentId.value??'root') : 'edit:'+selected.value!.id);
});

async function reloadNodes() {
  if (!await confirmDiscard()) return;
  cancelAutosaveTimer();
  if (await load()) {
    recovery.clearCurrent();
    if (selected.value?.kind === 'chapter' && !chapterRecovery.value) clearChapterRecovery(selected.value.id);
    restoreEditor();
    resetDate();
    sectionDrafts.value?.reset();
  }
}

async function runChange(work: () => Promise<void | false>, okText:string | (()=>string), reloadAfter: boolean | VerifySave = true) {
  if (busy.value || autosavingChapter.value || sectionDrafts.value?.working) return;
  cancelAutosaveTimer();
  busy.value = true; errorText.value=''; statusText.value='';
  try {
    if (await work() === false) return;
    if (!reloadAfter || await load(typeof reloadAfter==='function'?reloadAfter:undefined)) {
      statusText.value = typeof okText==='function' ? okText() : okText;
      if (selected.value?.kind === 'chapter' && !editorDirty.value) {
        if (!chapterRecovery.value) clearChapterRecovery(selected.value.id);
        autosaveConflict = false;
        autosaveStatus.value = 'idle';
      }
    } else {
      errorText.value = t('studioPostUpdateRefreshError');
    }
  } catch (e: unknown) {
    errorText.value = localizeMutationError(e, language.value, t, t('studioSaveError'), t('apiMutationResultUnknown'));
  } finally {
    busy.value = false;
    if (selected.value?.kind === 'chapter' && editorDirty.value) scheduleChapterAutosave();
  }
}
async function openCreate(parentId: string | null, preferredKind: ReaderKind) {
  if (busy.value || autosavingChapter.value || !await confirmDiscard()) return;
  if (selected.value?.kind === 'chapter' && !chapterRecovery.value) clearChapterRecovery(selected.value.id);
  cancelAutosaveTimer();
  restoreEditor();
  createParentId.value = parentId;
  if (parentId) selectedSeriesId.value = owningSeriesId(parentId);
  else selectedSeriesId.value = null;
  createKind.value = preferredKind;
  createCharacters.value = '[]';
  createClasses.value = '[]';
  chapterPages.value = [''];
  selectedPage.value = 0;
  createTitle.value = '';
  createTimelineYear.value = '';
  createBody.value = '';
  createUsagePeriod.value = '';
  createWordIsPublic.value = true;
  createMeanings.value = preferredKind==='word'
    ? JSON.stringify([{id:crypto.randomUUID(),partOfSpeechId:'',definition:'',etymologies:[]}]) : '[]';
  createCategoryPresets.value = '[]';
  createTipTags.value = '[]';
  createTipRelatedIds.value = '[]';
  createGeneration.value++;
  createOpen.value = true;
}
async function createItem() {
  if (busy.value || composingBody.value || !validateTitle()) return;
  if (createKind.value==='language' && languageStructureField.value && !await languageStructureField.value.validateRequiredFields()) return;
  const yearKey=timelineYearKey(createKind.value);
  if(yearKey && !createFixedBase.value && (invalidTimelineYear(createTimelineYear.value)||(createKind.value==='periodization'&&!createTimelineYear.value.trim()))){rejectTimelineYear();return;}
  if (creatingWord.value && wordMeaningsField.value &&
      (!await wordMeaningsField.value.validatePartOfSpeech() || !await wordMeaningsField.value.validateOrigins())) {
    errorText.value = ''; statusText.value = '';
    return;
  }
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
            title:createTitle.value.trim(), ...(createBodyLabel.value ? {body:createBody.value} : {}),
            ...(createKind.value === 'chapter' ? { pages:[...chapterPages.value] } : {}),
            details:createKind.value === 'category' ? { presets:createCategoryPresets.value } :
              createKind.value === 'word' ? { meanings: meaningfulRows(createMeanings.value) } :
              createKind.value === 'language' ? {characters:createCharacters.value,wordClasses:createClasses.value,usagePeriod:createUsagePeriod.value} :
              createKind.value === 'tip' ? {tagIds:createTipTags.value,relatedTipIds:createTipRelatedIds.value} :
              yearKey ? {[yearKey]:createFixedBase.value?'0':createTimelineYear.value} : {},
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
    // The user may already have confirmed discarding this form while the request was pending.
    if (isDisposed() || !editorRouteActive.value) return false as const;
    if (source?.kind==='create') finalizingWordNavigation.value=true;
    if (source?.kind==='create' && (source.title!==createTitle.value || source.meanings!==createMeanings.value)) {
      createdWordBuffer.value={id:response.id,seriesId:source.seriesId,languageId:source.languageId,
        title:createTitle.value,meanings:meaningfulRows(createMeanings.value)};
    }
    recovery.leave();
    createOpen.value = false;
    selectedId.value = response.id;
    // The new child is not in byId until the server readback. Resolve its
    // series from its already-validated parent to keep the creation context.
    selectedSeriesId.value = createKind.value === 'series'
      ? response.id : owningSeriesId(createParentId.value);
    createdId = response.id;
  }, t('studioCreated'), saved => saved.id===createdId && saved.kind===createKind.value && saved.parentId===createParentId.value);
  if (createdId) {
    await nextTick();
    const seriesId=selectedSeriesId.value;
    if(seriesId && selected.value?.id===createdId){
      restoreEditor();
      const path=adminEditPath(seriesId,createKind.value,createdId);
      try { advanceEditor(editorRoutePath,path); await navigateTo(path, {replace:true}); }
      catch { errorText.value=t('studioPostUpdateRefreshError'); }
      finally {
        if (editorRouteActive.value && !isDisposed()) createdDraftPath.value=path;
        finalizingWordNavigation.value=false;
      }
    } else {
      if (seriesId && !isDisposed()) createdDraftPath.value=adminEditPath(seriesId,createKind.value,createdId);
      finalizingWordNavigation.value=false;
    }
  }
  if (source?.kind==='create' && duplicateOutcome.wordId && !isDisposed() && editorRouteActive.value) {
    await handoffDuplicate(source,duplicateOutcome.wordId);
  }
}
function currentDraft(kind:ReaderKind):Content {
  return {
    title:form.title,
    ...(hasIndependentBody(kind) ? {body:kind==='chapter' ? joinChapterPages(chapterPages.value) : form.body} : {}),
    ...(kind==='chapter' ? {pages:[...chapterPages.value]} : {}),
    details:{...form.details},
  };
}
const canReview=computed(()=>!!auth.value?.authenticated && !!menuAuth.value?.authenticated && editorRouteActive.value);
let comparisonId:number|undefined;
const activeDialogId=()=>dialog.value?.id;
function dismissComparison(){
  if(comparisonId!==undefined && dialog.value?.id===comparisonId)resolveDialog(false);
}
watch([canReview,selectedId],dismissComparison,{flush:'sync'});
onBeforeUnmount(dismissComparison);

// Read into a separate context. Loading into the live editor here would pair
// unreviewed server changes with our older buffer and enable silent overwrite.
async function compareDraft(node:AdminEditorTarget) {
  const target=props.canonicalTarget;
  if(!canReview.value || !target || target.nodeId!==node.id || target.kind!==node.kind || dialog.value)return null;
  const active=()=>!isDisposed() && canReview.value && selected.value===node && selectedSeriesId.value===target.seriesId;
  busy.value=true;
  errorText.value='';
  statusText.value='';
  try {
    const {nodes:latest}=await readAuthorSnapshot();
    if(!active())return null;
    const context=new Map(latest.map(n=>[n.id,n]));
    const remote=context.get(node.id);
    if(!isEditable(remote) || remote.kind!==node.kind || !Number.isSafeInteger(remote.revision) ||
       owningSeriesId(remote.id,context)!==target.seriesId){
      errorText.value=t('apiErrorNotFound');
      return null;
    }
    const tags=new Map<string,string>();
    if(node.kind==='tip' && (remote.draft.details.tagIds || form.details.tagIds)){
      const catalog=await $fetch<{id:string;seriesId:string;name:string}[]>('/api/admin/series/'+encodeURIComponent(target.seriesId)+'/masters/tags');
      if(!active())return null;
      for(const tag of catalog)if(tag.seriesId===target.seriesId)tags.set(tag.id,tag.name);
    }
    const local=currentDraft(node.kind);
    const serverText=draftComparisonText(remote,remote.draft,context,tags,t);
    let localText:string|null=null;
    try { localText=draftComparisonText(node,local,byId.value,tags,t); }
    catch { /* Incomplete structured fields must not block reading the saved draft. */ }
    const complete=localText!==null && !!local.title.trim();
    const details=[
      publicationWords('最新の下書き','Latest draft')+'\n'+serverText,
      publicationWords('手元の入力','Your input')+'\n'+(localText??local.title),
    ];
    if(dialog.value)return null;
    const confirm=showConfirmation(complete
      ? publicationWords('最新の下書きを手元の入力で上書きしますか？','Overwrite the latest draft with your input?')
      : publicationWords('手元に未完成の項目があります。入力を確認してください。','Some fields are incomplete. Review your input before saving.'),
      details,{cancel:publicationWords('入力を保持して戻る','Keep my input and go back'),
        accept:complete?t('dialogOverwrite'):publicationWords('入力欄へ移動','Go to form'),danger:complete});
    comparisonId=activeDialogId();
    if(!await confirm || !active())return null;
    if(!complete){
      await nextTick();
      titleField.value?.focus();
      return null;
    }
    return {revision:remote.revision,local};
  }catch(error){
    const status=(error as {status?:number})?.status;
    if(active())errorText.value=status===401?t('apiErrorUnauthenticated'):status===403?t('apiErrorForbidden'):
      status===404?t('apiErrorNotFound'):publicationWords('最新の下書きを確認できませんでした。入力を保持しています。','Could not check the latest draft. Your input is retained.');
    return null;
  }finally{
    comparisonId=undefined;
    busy.value=false;
  }
}
async function saveDraft() {
  const node = selected.value;
  if (!node || busy.value || autosavingChapter.value || sectionDrafts.value?.working) return;
  const reviewRequired=hasDraftConflict.value;
  const reviewed=reviewRequired?await compareDraft(node):null;
  if ((reviewRequired && !reviewed) || !validateTitle()) return;
  const yearKey=timelineYearKey(node.kind);
  if(yearKey && !editFixedBase.value && (invalidTimelineYear(form.details[yearKey])||(node.kind==='periodization'&&!form.details[yearKey]?.trim()))){rejectTimelineYear();return;}
  if (node.kind === 'language' && languageStructureField.value && !await languageStructureField.value.validateRequiredFields()) {
    errorText.value = ''; statusText.value = ''; return;
  }
  if (node.kind === 'word' && wordMeaningsField.value && (!await wordMeaningsField.value.validatePartOfSpeech() || !await wordMeaningsField.value.validateOrigins())) {
    errorText.value = ''; statusText.value = ''; return;
  }
  const content=currentDraft(node.kind);
  if(reviewed && (!canReview.value || isDisposed() || selected.value!==node ||
      JSON.stringify(reviewed.local)!==JSON.stringify(content)))return;
  const expectedRevision=reviewed?.revision ?? recoveredDraftRevision.value ?? node.revision;
  const source=captureDuplicateSource();
  const duplicateOutcome:{wordId:string|null}={wordId:null};
  await runChange(async () => {
    try {
      await $fetch('/api/admin/nodes/' + node.id, {
        method:'PATCH',
        body: {expectedRevision,content},
      });
      recoveredDraftRevision.value=null;
      manualConflict.value=null;
      if(node.kind==='chapter'){
        autosaveConflict=false;
        autosaveStatus.value='idle';
      }
    } catch(error:unknown) {
      const targetId=duplicateTarget(error);
      if(source?.kind==='edit' && targetId){duplicateOutcome.wordId=targetId;return false as const;}
      if(isAutosaveRevisionConflict(error) && selected.value===node){
        manualConflict.value='rejected';
        if(node.kind==='chapter'){
          autosaveConflict=true;
          autosaveStatus.value='conflict';
        }
        return false as const;
      }
      throw error;
    }
  }, t('studioDraftSaved'), saved=>saved.id===node.id && saved.revision===expectedRevision+1);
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
  }, t('studioMoveCategorySaved'), saved=>saved.id===node.id && saved.revision===node.revision+1 && saved.parentId===categoryId);
}
async function updateOwnPublication(kind:'snapshot'|'visibility'|'date',reserve=false) {
  const node=selected.value;
  if(!node||busy.value||autosavingChapter.value)return;
  const operation = kind==='snapshot' ? snapshotActionMessages(node)
    : kind==='visibility' ? visibilityActionMessages(node,!node.isPublic) : null;
  if(kind==='visibility'&&operation?.success===null){errorText.value=t('pubPublishFirst');return;}
  const op = kind === 'snapshot' ? 'publish' : kind === 'date' ? 'schedule' : node.isPublic ? 'hide' : 'show';
  const publishing=op==='publish'||op==='show';
  if (kind==='date' && node.kind!=='series')return;
  if(publishing&&(reserve?!validReservation():!canPublishNow.value))return;
  const original=publicStartInput.value;
  const plan=planPublication(node,op,publishing&&!reserve?'':original,publicStartError.value);
  if (!plan) {
    publicStartError.value = true;
    errorText.value=''; statusText.value=''; publicStartField.value?.focus(); return;
  }
  const start = plan.serverTime ? t('pubNow') : (plan.submitted ?? savedSchedule(node)) || t('pubUnset');
  const accept=reserve?reserveLabel.value:publishing&&!(privateWord.value&&op==='publish')?publishLabel.value:operation?t(operation.label):'';
  if(operation&&!await showConfirmation(t(operation.confirmation), [
    ...publicationTargetParents<AdminEditorNode>(node,byId.value,!props.canonicalTarget).map(parent=>kinds.value[parent.kind]+' '+parent.draft.title),
    kinds.value[node.kind]+' '+node.draft.title,
    t('pubDateLabel')+formatJstSeconds(start)+' (JST)',
  ],{accept,cancel:t('dialogCancel'),danger:op==='hide'}))return;
  if(selected.value?.id!==node.id || busy.value || autosavingChapter.value || original!==publicStartInput.value)return;
  if(reserve&&!validReservation())return;
  await runChange(async()=>{
    const result = await $fetch<PublicationResult>('/api/admin/nodes/'+encodeURIComponent(node.id)+'/'+plan.endpoint,
      {method:'POST',body:reserve?{...plan.body,reservation:true}:plan.body});
    if (!await load(saved=>matchesPublication(plan,result,saved))) {
      errorText.value = t('studioPostUpdateRefreshError');
      return false;
    }
    if (plan.submitted !== undefined && publicStartInput.value === original) resetDate();
  },()=>t(publicationSuccess(plan,authorityNow.value,operation?.success ?? 'pubDateSaved')), false);
  if (publishing && plan.isPublic && editorOrigin.value?.fromGrid && statusText.value && !errorText.value &&
      !hasUnsavedChanges.value && !sectionDrafts.value?.working) {
    await navigateTo(editorOrigin.value.source);
  }
}
async function softDeleteSelected() {
  const node = selected.value;
  if (!node || !canSoftDeleteOwnState(node) || !await confirmDiscard() ||
      !await showConfirmation(t('studioSoftDeleteConfirm'), [node.draft.title], 'delete')) return;
  await runChange(async () => {
    await $fetch('/api/admin/nodes/' + node.id + '/soft-delete', {
      method: 'POST', body: { expectedRevision: node.revision },
    });
    if (node.kind === 'chapter' && !chapterRecovery.value) clearChapterRecovery(node.id);
  }, t('studioSoftDeleted'));
}
</script>

<template>
  <div v-if="editorRouteActive" :class="{'chapter-layout':(createOpen?createKind:selected?.kind)==='chapter'}">
    <TopicPath :items="editorBreadcrumbs" />
    <ReaderPanel>
      <PageTitle :title="canonicalTitle">
        <template #actions>
          <ActionButton v-if="auth?.authenticated && selected && !createOpen && canSoftDeleteOwnState(selected)"
            tone="danger" icon :disabled="busy || autosavingChapter"
            :aria-label="selected.draft.title+' - '+t('studioSoftDelete')" :title="t('studioSoftDelete')"
            @click="softDeleteSelected"><i class="bi bi-trash3" aria-hidden="true" /></ActionButton>
        </template>
        <template #tools>
          <ActionButton v-if="editorOrigin && !createOpen" :to="editorOrigin.source">{{ language==='en'?'Back':'戻る' }}</ActionButton>
          <ActionButton v-if="auth?.authenticated && selected && !createOpen" :disabled="busy || autosavingChapter" @click="reloadNodes">{{ t('studioReload') }}</ActionButton>
          <ActionButton v-if="chapterPreviewPath" :to="chapterPreviewPath"
            :aria-disabled="busy || autosavingChapter || composingBody ? 'true' : undefined">{{ t('studioDraftPreview') }}</ActionButton>
        </template>
      </PageTitle>
      <AdminKindNavigation v-if="canonicalKind && canonicalKind!=='series' && selectedSeriesId"
        :series-id="selectedSeriesId" :kind="canonicalKind" />
      <p v-if="authPending" role="status">{{ t('studioAuthChecking') }}</p>
      <div v-else-if="!auth?.configured" role="alert">
        <p>{{ t('studioAuthNotConfigured') }}</p>
        <p class="note">{{ t('studioAnonymousReadable') }}</p>
      </div>
      <div v-else-if="!auth.authenticated">
        <p>{{ t('studioLoginRequired') }}</p>
        <ActionButton variant="solid" class="login-link" href="/api/auth/discord">{{ t('studioDiscordLogin') }}</ActionButton>
      </div>
      <template v-else>
        <p v-if="statusText" class="status-success" role="status">{{ statusText }}</p>
        <AuthorRecoveryNotice :recovery="guardedRecovery" :disabled="busy || autosavingChapter" />
        <p v-if="errorText" class="error-text" role="alert">{{ errorText }}</p>
        <ActionButton v-if="errorText && !selected && props.canonicalTarget && createdWordBuffer?.id===props.canonicalTarget.nodeId"
          @click="initializeEditor">{{ t('studioReload') }}</ActionButton>
        <ActionButton v-if="createdDraftPath" variant="solid" :to="createdDraftPath" replace>{{ t('studioOpenCreatedDraft') }}</ActionButton>
        <ActionButton v-if="handoffRecoveryAvailable" variant="solid" :disabled="busy" @click="returnToHandoffSource()">{{ t('studioWordDuplicateRecover') }}</ActionButton>
        <div class="studio-grid">
          <section class="studio-editor" :inert="finalizingWordNavigation" :aria-label="t('studioEditorForm')">
            <AuthorReferencePanel v-if="selectedSeriesId && ['chapter','tip','tipSection','word','event'].includes(createOpen ? createKind : selected?.kind ?? '')"
              :series-id="selectedSeriesId" :selected-id="createOpen ? selectedSeriesId : selected!.id" />
            <form v-if="createOpen" class="create-form" :inert="creatingStructuredDraft" @submit.prevent="createItem">
              <p class="create-kind">{{ t('studioKindLabel') }}：{{ kinds[createKind] }}</p>
              <p v-for="parent in createContextParents" :key="parent.id" class="create-parent note">{{ kinds[parent.kind] }}：{{ parent.draft.title }}</p>
              <p v-if="(createKind==='tip'||createKind==='tipSection') && createSettingParent" class="tip-create-parent note">{{ kinds[createSettingParent.kind] }}：{{ createSettingParent.draft.title }}</p>
              <TimelineYearEditor ref="timelineYearField" v-if="createKind==='event'" kind="event" v-model="createTimelineYear"
                :period-title="createEventPeriod?.draft.title" :offset="createEventPeriod?.draft.details.relativeYears" :base-title="createBaseTitle" />
              <label>{{ titleLabel }}<input ref="titleField" v-model="createTitle" data-field="title" required :disabled="creatingStructuredDraft"
                :aria-invalid="titleError?'true':undefined" :aria-describedby="titleError?titleErrorId:undefined" @invalid.prevent="validateTitle()" /></label>
              <p v-if="titleError" :id="titleErrorId" class="error-text" role="alert">{{ titleError }}</p>
              <TimelineYearEditor ref="timelineYearField" v-if="createKind==='periodization'" kind="periodization" v-model="createTimelineYear" :base-title="createBaseTitle" :fixed-base="createFixedBase" />
              <label v-if="createKind==='language'">{{ t('languageUsagePeriod') }}<input v-model="createUsagePeriod" :disabled="creatingStructuredDraft" /></label>
              <label v-if="createBodyLabel">{{ t(createBodyLabel) }}
                <textarea v-model="createBody" data-field="body" rows="5" :disabled="creatingStructuredDraft" />
              </label>
              <fieldset v-if="createKind==='chapter' || createKind==='language'" class="create-fields" :disabled="busy">
                <ChapterManuscriptEditor v-if="createKind==='chapter'" v-model:pages="chapterPages" v-model:page="selectedPage" v-model:composing="composingBody"
                    :busy="busy" @error="errorText = $event" />
                <LanguageStructureEditor v-else ref="languageStructureField"
                  v-model:characters="createCharacters" v-model:word-classes="createClasses" />
              </fieldset>
              <CategoryPresetEditor v-if="createKind==='category'" v-model="createCategoryPresets" />
              <TipLinksEditor v-if="createKind==='tip'" :key="createGeneration" v-model:tags="createTipTags" v-model:related-tip-ids="createTipRelatedIds"
                :parent-id="createParentId ?? undefined" :nodes="nodes" />
              <label v-if="createKind === 'word'" class="create-visibility-option">
                <input v-model="createWordIsPublic" type="checkbox" :disabled="busy" />
                {{ t('studioWordInitialVisibility') }}
              </label>
              <p v-if="createKind === 'word'" class="note">{{ t('studioWordInitialVisibilityNote') }}</p>
              <template v-if="createKind === 'word'">
                <ul v-if="spellingWarnings.length" class="spelling-warnings" :aria-label="t('studioSpellingWarnings')">
                  <li v-for="warning in spellingWarnings" :key="warning.code">{{ warning.message }}</li>
                </ul>
                <p v-if="rulesFailed" role="alert">{{ t('wordRulesLoadFailed') }}
                  <ActionButton @click="retryRules">{{ t('studioReload') }}</ActionButton>
                </p>
                <p v-if="originsFailed" role="alert">{{ t('wordOriginsLoadFailed') }}
                  <ActionButton @click="retryOrigins">{{ t('studioReload') }}</ActionButton>
                </p>
                <WordMeaningsEditor ref="wordMeaningsField" v-model="createMeanings" creating
                  :languages="activeWordLanguages" :words="activeWordReferences" :word-classes="activeWordClasses">
                  <template #empty-class-action>
                    <NuxtLink v-if="selectedSeriesId && createParentId" :to="adminEditPath(selectedSeriesId,'language',createParentId)">{{ t('wordManageClasses') }}</NuxtLink>
                  </template>
                </WordMeaningsEditor>
              </template>
              <div class="action-row commit-actions">
                <ActionButton :disabled="busy" @click="cancelCreate">{{ t('studioCancel') }}</ActionButton>
                <ActionButton variant="solid" type="submit" :disabled="busy || composingBody">{{ t('studioCreate') }}</ActionButton>
              </div>
            </form>
            <template v-else-if="selected && !createdDraftPath">
              <p v-for="parent in editContextParents" :key="parent.id" class="edit-parent note">{{ kinds[parent.kind] }}：{{ parent.draft.title }}</p>
              <ActionButton v-if="addTipPath" variant="solid" class="add-category-tip" :to="addTipPath">
                {{ t('tipAddInCategory') }}
              </ActionButton>
              <p v-if="tipSectionParent && selectedSeriesId" class="tip-section-parent">
                <NuxtLink :to="adminEditPath(selectedSeriesId,'tip',tipSectionParent.id)">{{ t('tipSectionBack') }}：{{ tipSectionParent.draft.title }}</NuxtLink>
              </p>
              <div v-if="selected.kind === 'chapter'" class="chapter-autosave" role="status">
                <p v-if="chapterRecovery">{{ t('studioRecoveryAvailable') }}
                  <ActionButton variant="solid" @click="restoreChapterRecovery">{{ t('studioRecoverDraft') }}</ActionButton>
                </p>
                <p v-if="autosaveStatus === 'pending'">{{ t('studioAutosavePending') }}</p>
                <p v-else-if="autosaveStatus === 'saved'">{{ t('studioAutosaveSaved') }} <time v-if="autosaveConfirmedAt!==null" :datetime="new Date(autosaveConfirmedAt).toISOString()">{{ formatJstDisplay(autosaveConfirmedAt,language) }} JST</time></p>
                <p v-else-if="autosaveStatus === 'failed'" class="error-text" role="alert">{{ t('studioAutosaveFailure') }}
                  <ActionButton variant="solid" @click="retryChapterAutosave">{{ t('studioAutosaveRetry') }}</ActionButton>
                </p>
              </div>
              <div v-if="hasDraftConflict" class="draft-conflict">
                <p v-if="!errorText && manualConflict==='recovered'" role="status">
                  {{ publicationWords('復元した入力より新しい下書きがあります。保存前に内容を確認してください。',
                    'The saved draft is newer than your restored input. Review it before saving.') }}
                </p>
                <p v-else-if="!errorText" role="alert" class="error-text">
                  {{ publicationWords(kinds[selected.kind]+'「'+selected.draft.title+'」を保存できませんでした。',
                    'Could not save '+kinds[selected.kind]+' “'+selected.draft.title+'”.') }}
                  <span v-if="manualConflict">{{ publicationWords('他の編集により更新されています。','Another edit has changed this item.') }}</span>
                  <span v-else>{{ t('studioAutosaveConflict') }}</span>
                </p>
                <ActionButton :disabled="busy || autosavingChapter || sectionDrafts?.working || !canReview" @click="saveDraft">
                  {{ publicationWords('最新の下書きを確認','Review latest draft') }}
                </ActionButton>
              </div>
              <form @submit.prevent="saveDraft">
                <TimelineYearEditor ref="timelineYearField" v-if="selected.kind==='event'" kind="event" v-model="form.details.year"
                  :period-title="editEventPeriod?.draft.title" :offset="editEventPeriod?.draft.details.relativeYears" :base-title="editBaseTitle" />
                <label>{{ titleLabel }}<input ref="titleField" v-model="form.title" data-field="title" required
                  :aria-invalid="titleError?'true':undefined" :aria-describedby="titleError?titleErrorId:undefined" @invalid.prevent="validateTitle()" /></label>
                <p v-if="titleError" :id="titleErrorId" class="error-text" role="alert">{{ titleError }}</p>
                <label v-if="selected.kind==='language'">{{ t('languageUsagePeriod') }}<input v-model="form.details.usagePeriod" /></label>
                <TimelineYearEditor ref="timelineYearField" v-if="selected.kind==='periodization'" kind="periodization" v-model="form.details.relativeYears" :base-title="editBaseTitle" :fixed-base="editFixedBase" />
                <ul v-if="selected.kind === 'word' && spellingWarnings.length" class="spelling-warnings" :aria-label="t('studioSpellingWarnings')">
                  <li v-for="warning in spellingWarnings" :key="warning.code">{{ warning.message }}</li>
                </ul>
                <ChapterManuscriptEditor ref="manuscript" v-if="selected.kind === 'chapter'" v-model:pages="chapterPages" v-model:page="selectedPage" v-model:composing="composingBody"
                  :busy="busy" @error="errorText = $event" @composition-end="scheduleChapterAutosave()" />
                <label v-else-if="initialBodyLabel(selected.kind)">{{ t(initialBodyLabel(selected.kind)!) }}
                  <textarea v-model="form.body" data-field="body" rows="14"></textarea>
                </label>
                <CategoryPresetEditor v-if="selected.kind === 'category'" v-model="categoryPresets" />
                <TipLinksEditor v-if="selected.kind === 'tip'"
                  v-model:tags="tipTags" v-model:related-tip-ids="tipRelatedTipIds"
                  :selected-id="selected.id" :nodes="nodes">
                  <template #sections>
                    <TipSectionDrafts v-if="selectedSeriesId" ref="sectionDrafts" :key="selected.id"
                      :series-id="selectedSeriesId" kind="tipSection" :now="authorityNow" :owner-id="selected.id" :owner-title="selected.draft.title" :sections="currentTipSections" @refreshed="refreshChildren"
                      :status-for="statusFor" :tone-for="toneFor" :disabled="busy" @saved="refreshSection" />
                  </template>
                </TipLinksEditor>
                <LanguageStructureEditor ref="languageStructureField" v-if="selected.kind === 'language'"
                  v-model:characters="languageCharacters" v-model:word-classes="languageWordClasses" />
                <TipSectionDrafts v-if="selected.kind==='language'&&selectedSeriesId" ref="sectionDrafts" :key="'grammar-'+selected.id"
                  :series-id="selectedSeriesId" kind="grammar" :now="authorityNow" :owner-id="selected.id" :owner-title="selected.draft.title" :sections="currentLanguageGrammar"
                  :status-for="statusFor" :tone-for="toneFor" :disabled="busy" @saved="refreshSection" @refreshed="refreshChildren" />
                <WordMeaningsEditor ref="wordMeaningsField" v-if="selected.kind === 'word'" v-model="wordMeanings"
                  :languages="activeWordLanguages" :words="activeWordReferences" :word-classes="activeWordClasses">
                  <template #empty-class-action>
                    <NuxtLink v-if="selectedSeriesId && selected.parentId" :to="adminEditPath(selectedSeriesId,'language',selected.parentId)">{{ t('wordManageClasses') }}</NuxtLink>
                  </template>
                </WordMeaningsEditor>
                <div class="action-row commit-actions">
                  <ActionButton variant="solid" type="submit" :disabled="busy || autosavingChapter || sectionDrafts?.working">{{ t('studioSaveDraft') }}</ActionButton>
                </div>
              </form>
              <div v-if="selected.kind === 'tip' && movableCategories.length > 1" class="move-category-controls">
                <label>{{ t('studioCategoryTarget') }}
                  <select v-model="moveCategoryTarget" :disabled="busy">
                    <option v-for="category in movableCategories" :key="category.id" :value="category.id">{{ category.draft.title }}</option>
                  </select>
                </label>
                <ActionButton
                  :disabled="busy || editorDirty || moveCategoryTarget === selected.parentId"
                  @click="moveTipCategory">{{ t('studioMoveCategory') }}</ActionButton>
                <p v-if="editorDirty" class="note">{{ t('studioMoveSaveFirst') }}</p>
              </div>
              <hr />
              <section class="publication-editor" :aria-label="t('studioPublicationSettings')">
                <h3>{{ publicationWords('公開日時','Publication date') }}</h3>
                <p v-if="previousDate!==null">{{ publicationWords('前回の公開日時：','Previous publication: ') }}<time>{{ formatJstSeconds(previousDate) }} JST</time></p>
                <p v-if="selected.publicSince!==null && authorityNow!==null && selected.publicSince>authorityNow" class="scheduled-edition">
                  {{ selected.live ? publicationWords('次稿予約','Next edition') : publicationWords('初回予約','First publication') }} {{ formatJstSeconds(selected.publicSince) }} JST
                </p>
                <p class="publication-effective-status" role="status" :class="{ 'visually-hidden':publicationStatus===t('pubVisible')||!selected.published }">
                  <PublicationStatus :value="toneFor(selected)">{{ publicationStatus }}</PublicationStatus>
                </p>
                <JstDateTimeField :key="publicStartKey" ref="publicStartField" v-model="publicStartInput"
                  :disabled="busy" :label="t('studioPublicStartDate')+' JST'"
                  :aria-invalid="publicStartError?'true':undefined" :aria-describedby="publicStartError?publicStartErrorId:undefined" @invalid="changeDateError" />
                <p v-if="publicStartError" :id="publicStartErrorId" class="error-text" role="alert">{{ t('studioPublicationDateFormat') }}</p>
                <p v-else-if="dateDirty && publicStartInput && !canReserve" role="status" class="note">{{ publicationWords('予約には未来の日時を指定してください。','Choose a future date to schedule publication.') }}</p>
                <p v-if="editorDirty" class="note">{{ publicationWords('公開対象は保存済みの原稿です。','Publication uses the saved draft.') }}</p>
                <div class="action-row publication-actions">
                  <ActionButton class="reset-date" :disabled="busy||!dateDirty" @click="resetDate">{{ publicationWords('日付をリセット','Reset date') }}</ActionButton>
                  <ActionButton v-if="selected.kind==='series'" variant="solid" :disabled="busy||!selected.published||!dateDirty||publicStartError"
                    @click="updateOwnPublication('date')">{{ t('studioSetDate') }}</ActionButton>
                  <ActionButton v-if="selected.isPublic && individualPublicationActions(selected).visibility" tone="danger"
                    :disabled="busy||autosavingChapter" @click="updateOwnPublication('visibility')">{{ t('studioHide') }}</ActionButton>
                  <ActionButton v-if="privateWord"
                    :disabled="busy||!canPublishNow" @click="updateOwnPublication('snapshot')">{{ t('pubActionPrivateApply') }}</ActionButton>
                  <template v-if="!privateWord||selected.published">
                    <ActionButton :variant="!canReserve ? 'solid' : 'outline'" :disabled="busy||autosavingChapter||!canPublishNow"
                      @click="updateOwnPublication(selected.published&&!selected.isPublic?'visibility':'snapshot')">{{ publishLabel }}</ActionButton>
                    <ActionButton :variant="canReserve ? 'solid' : 'outline'" :disabled="busy||autosavingChapter||!canReserve"
                      @click="updateOwnPublication(selected.published&&!selected.isPublic?'visibility':'snapshot',true)">{{ reserveLabel }}</ActionButton>
                  </template>
                </div>
                <ActionButton v-if="selected.kind!=='series' && selected.published"
                  :to="'/admin/series/'+encodeURIComponent(selectedSeriesId??'')+'/publication?target='+selected.id">{{ publicationWords('公開管理で日時を変更','Edit date in publication management') }}</ActionButton>
              </section>
            </template>
          </section>
        </div>
      </template>
    </ReaderPanel>
  </div>
</template>

<style scoped>
.chapter-layout :deep(.page-title) {margin-block:.25rem;gap:.4rem;}
.chapter-layout :deep(.page-title h1) {font-size:1.15rem;margin:0;line-height:1.35;}
.chapter-layout .studio-grid {margin-top:.35rem;}
.chapter-layout .studio-editor {padding-block:.3rem;}
.chapter-layout .studio-editor :is(.create-kind,.create-parent,.edit-parent) {display:inline;font-size:var(--font-size-s);margin:0 .7rem 0 0;overflow-wrap:anywhere;}
.chapter-layout .chapter-autosave {font-size:var(--font-size-s);}
.chapter-layout .chapter-autosave p,.chapter-layout form>label {margin:.25rem 0;}
.chapter-layout :deep(.manuscript-toolbar) {margin-block:.25rem;}
@media(max-width:60rem){
  .chapter-layout .studio-editor {padding:.3rem;border:0;background:transparent;}
  .chapter-layout :deep(.manuscript-toolbar) {gap:.25rem;}
  .chapter-layout :deep(.manuscript-actions) {gap:.25rem;}
}

.publication-actions { justify-content:flex-end; }
.reset-date { margin-inline-end:auto; }
.create-fields { min-inline-size:0; margin:0; padding:0; border:0; }
.section-header { display:flex;justify-content:space-between;align-items:center;gap:1rem; }
.studio-grid { container-type:inline-size;display:grid;grid-template-columns:minmax(0,1fr);gap:1rem;margin-top:1.5rem; }
.studio-editor { padding:1rem;background:var(--color-background-soft);border:1px solid var(--color-border-base);border-radius:var(--radius-panel);min-width:0; }
.add-category-tip { margin-block:.5rem; }
@media (max-width:60rem) {
  .studio-editor { padding-inline:.5rem; }
}
.studio-editor :deep(:is(input, textarea, select, button, a)) { scroll-margin-block-start:calc(var(--header-height, 4rem) + .5rem); }
@media(min-width:60.01rem) {
  .studio-editor:has(> .author-reference) { position:relative; padding-inline-end:calc(34% + 2rem); }
  .studio-editor > .author-reference {position:absolute; inset:1rem 1rem 1rem auto; width:34%;}
}
.section-header h2 { margin:0; font-size:1.1rem; }
.studio-editor h2 { overflow-wrap:anywhere; }
label { display:block;margin-block:var(--space-field-group-gap);font-weight:650; }
textarea { min-height:6rem;resize:vertical;line-height:1.7; }
.create-visibility-option { display:flex;align-items:center;gap:.6rem; }
.create-visibility-option input { display:inline-block;width:auto;margin:0; }
.action-row { display:flex;flex-wrap:wrap;gap:.6rem;margin:1rem 0; }
hr { border:0;border-top:1px solid var(--color-border-base);margin:1.5rem 0; }
.spelling-warnings { color:var(--color-text-warning);margin:.25rem 0 1rem; }
.action-row.commit-actions { justify-content:flex-end; }
</style>
