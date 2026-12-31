<script setup lang="ts">
import { useId, type ObjectDirective } from 'vue';
import type { WordMeaning, WordEtymology } from '@eternalia/contracts';
import { wordClassInputPolicy } from '~/utils/word-class-input-policy';
import { moveLanguageClass as moveAdjacent } from '~/utils/language-class-order';
import AdjacentOrderButtons from './AdjacentOrderButtons.vue';
const { t } = useUiLocale();

type Choice = { id: string; title: string; parentId?: string | null; definition?: string };
const props = defineProps<{
  modelValue: string;
  creating?: boolean;
  languages: Choice[];
  words: Choice[];
  wordClasses: Choice[];
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const meanings = ref<WordMeaning[]>([]);
const parseError = ref('');
const posValidationRequested = ref(false);
const posId = useId();
const posNotice = ref<HTMLElement|null>(null);
watch(() => props.modelValue, raw => {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(value)) throw new Error('Not a meaning array');
    meanings.value = value as WordMeaning[];
    parseError.value = '';
  } catch {
    parseError.value = t('wordMeaningParseError');
  }
}, { immediate: true });
watch(meanings, value => {
  if (parseError.value) return;
  const encoded = JSON.stringify(value);
  if (encoded !== props.modelValue) emit('update:modelValue', encoded);
}, { deep: true });
function classPolicy(meaning: WordMeaning) {
  return wordClassInputPolicy(props.wordClasses.length > 0,
    !!meaning.partOfSpeechId && !props.wordClasses.some(item => item.id === meaning.partOfSpeechId));
}
function partOfSpeechLabel(index: number) {
  return t(props.creating && index === 0 ? 'studioWordCreatePartOfSpeech' : 'wordPartOfSpeech');
}
function posInvalid(meaning: WordMeaning) {
  if (props.creating && meanings.value.length === 1 && !meaning.partOfSpeechId &&
      !meaning.definition.trim() && !meaning.etymologies.length) return false;
  return !meaning.partOfSpeechId || classPolicy(meaning).showLegacy;
}
function posError(meaning: WordMeaning) {
  return posValidationRequested.value && posInvalid(meaning);
}
function posFieldId(meaning: WordMeaning) {
  return posId + '-pos-' + meaning.id;
}
const emptyClassError = computed(() => !props.wordClasses.length && meanings.value.some(posError));
async function validatePartOfSpeech(): Promise<boolean> {
  if (parseError.value) return true;
  const invalid = meanings.value.find(posInvalid);
  if (!invalid) { posValidationRequested.value = false; return true; }
  posValidationRequested.value = true;
  await nextTick();
  if (props.wordClasses.length) document.getElementById(posFieldId(invalid))?.focus();
  else posNotice.value?.querySelector('a')?.focus();
  return false;
}
const originValidationRequested = ref(false);
const originFieldId = (meaning: {id:string}, origin: {id:string}) => posId + '-origin-' + meaning.id + '-' + origin.id;
const originInvalid = (origin: {languageId?:string;note:string}) => !origin.languageId && !origin.note.trim();
const originError = (origin: {languageId?:string;note:string}) => originValidationRequested.value && originInvalid(origin);
async function validateOrigins(): Promise<boolean> {
  const meaning = meanings.value.find(m => m.etymologies.some(originInvalid));
  const origin = meaning?.etymologies.find(originInvalid);
  originValidationRequested.value = !!origin;
  if (!meaning || !origin) return true;
  await nextTick();
  document.getElementById(originFieldId(meaning, origin))?.focus();
  return false;
}
defineExpose({ validatePartOfSpeech, validateOrigins });
function addMeaning() {
  if (parseError.value) return;
  const id = crypto.randomUUID();
  meanings.value.push({ id, partOfSpeechId: '', definition: '', etymologies: [] });
  nextTick(() => {
    const select = document.getElementById(posId + '-pos-' + id) as HTMLSelectElement | null;
    if (select?.disabled) select.closest('section')?.querySelector('textarea')?.focus();
    else select?.focus();
  });
}
function moveMeaning(index: number, direction: -1 | 1) {
  if (parseError.value) return;
  meanings.value = moveAdjacent(meanings.value, index, direction);
}
function addOrigin(meaning: WordMeaning) {
  const id = crypto.randomUUID();
  meaning.etymologies.push({ id, note: '' });
  nextTick(() => document.getElementById(originFieldId(meaning,{id}))?.closest('.word-origin')?.querySelector('select')?.focus());
}
function moveOrigin(meaning: WordMeaning, index: number, direction: -1 | 1) {
  if (parseError.value) return;
  meaning.etymologies = moveAdjacent(meaning.etymologies, index, direction);
}
function removeOrigin(meaning: WordMeaning, origin: WordEtymology) {
  meaning.etymologies = meaning.etymologies.filter(item => item.id !== origin.id);
}
function wordsOf(origin: WordEtymology) {
  return props.words.filter(word => word.parentId === origin.languageId);
}
function originLabel(index: number, originIndex: number) {
  return t('wordMeaningTitle') + ' ' + (index + 1) + ' ' + t('wordOriginTitle') + ' ' + (originIndex + 1);
}
const languageTitles = computed(() => new Map(props.languages.map(l => [l.id, l.title])));
const wordTitles = computed(() => new Map(props.words.map(w => [w.id, w.title])));

// Keep the native fields in one row. Show their confirmed values below it
// only when the text plus the native arrow / search affordance will not fit.
const vFullSelection: ObjectDirective<HTMLElement & { observer?: ResizeObserver }> = {
  mounted(el) {
    const row = el.parentElement!;
    const controls = [row.querySelector('select')!, row.querySelector('input')!];
    const labels = [el.firstElementChild!, el.lastElementChild!];
    const widths = new Map<Element, number>();
    el.observer = new ResizeObserver(entries => {
      for (const entry of entries) widths.set(entry.target, entry.contentRect.width);
      el.toggleAttribute('data-clipped', controls.some((control, i) => {
        const width = widths.get(labels[i]!) ?? 0;
        return width > 0 && width + 18 > (widths.get(control) ?? 0);
      }));
    });
    for (const element of [...controls, ...labels]) el.observer.observe(element);
  },
  beforeUnmount(el) { el.observer?.disconnect(); },
};
</script>

<template>
  <fieldset class="word-meanings collection-editor">
    <legend><span class="heading-actions"><strong>{{ t('wordMeaningsLegend') }}</strong>
      <CollectionAddButton v-if="!parseError" :label="t('wordMeaningAdd')" @click="addMeaning" />
    </span></legend>
    <p class="note">{{ t('wordMeaningsNote') }}</p>
    <p v-if="parseError" class="error-text" role="alert">{{ parseError }}</p>
    <template v-else>
      <p v-if="!wordClasses.length" ref="posNotice" :id="posId + '-master'" class="note" :role="emptyClassError ? 'alert' : undefined">
        <span>{{ t('wordClassMasterEmpty') }}</span>
        <slot name="empty-class-action" />
      </p>
      <section v-for="(meaning, index) in meanings" :key="meaning.id" class="word-meaning">
        <div class="word-meaning-header">
          <h3>{{ t('wordMeaningTitle') }} {{ index + 1 }}</h3>
          <div class="word-order-actions">
            <AdjacentOrderButtons :index="index" :count="meanings.length"
              :target-label="t('wordMeaningTitle') + ' ' + (index + 1)" @move="moveMeaning(index, $event)" />
            <CollectionDeleteButton :label="t('wordMeaningDelete')" :target="t('wordMeaningTitle') + ' ' + (index + 1) + ' ' + meaning.definition"
              @remove="meanings.splice(index, 1)" />
          </div>
        </div>
        <label>{{ partOfSpeechLabel(index) }}
          <select :id="posFieldId(meaning)" v-model="meaning.partOfSpeechId" :disabled="!classPolicy(meaning).choiceEnabled"
            :aria-invalid="posError(meaning) ? 'true' : undefined"
            :aria-describedby="posError(meaning) ? (wordClasses.length ? posFieldId(meaning) + '-error' : posId + '-master') : undefined">
            <option value="">{{ t('wordUnspecified') }}</option>
            <option v-for="wordClass in wordClasses" :key="wordClass.id" :value="wordClass.id">
              {{ wordClass.title }}
            </option>
            <option v-if="classPolicy(meaning).showLegacy" disabled
              :value="meaning.partOfSpeechId">{{ t('wordLegacy') }}（{{ meaning.partOfSpeechId }}）</option>
          </select>
        </label>
        <p v-if="posError(meaning) && wordClasses.length" :id="posFieldId(meaning) + '-error'" class="error-text" role="alert">{{ t('wordClassRequired').replace('{field}', partOfSpeechLabel(index)) }}</p>
        <label>{{ t(creating && index === 0 ? 'studioWordCreateDefinition' : 'wordDefinition') }}
          <textarea v-model="meaning.definition" data-field="description" rows="3" />
        </label>
        <div class="heading-actions">
          <h4>{{ t('wordEtymologies') }}</h4>
          <CollectionAddButton :label="t('wordOriginAdd')" :context="t('wordMeaningTitle') + ' ' + (index + 1)" @click="addOrigin(meaning)" />
        </div>
        <div v-for="(origin, originIndex) in meaning.etymologies" :key="origin.id" class="word-origin">
          <div class="word-origin-header">
            <h5>{{ t('wordOriginTitle') }} {{ originIndex + 1 }}</h5>
            <div class="word-order-actions">
              <AdjacentOrderButtons :index="originIndex" :count="meaning.etymologies.length"
                :target-label="originLabel(index, originIndex)"
                @move="moveOrigin(meaning, originIndex, $event)" />
              <CollectionDeleteButton :label="t('wordOriginDelete')" :target="t('wordMeaningTitle') + ' ' + (index + 1) + ' - ' + t('wordOriginTitle') + ' ' + (originIndex + 1)"
                @remove="removeOrigin(meaning, origin)" />
            </div>
          </div>
          <div class="origin-fields">
            <label>{{ t('wordReferenceLanguage') }}
              <select v-model="origin.languageId" :aria-label="originLabel(index, originIndex) + ' - ' + t('wordReferenceLanguage')"
                :aria-invalid="originError(origin) ? 'true' : undefined" :aria-describedby="originError(origin) ? originFieldId(meaning, origin) + '-error' : undefined" @change="origin.wordId = undefined">
                <option value="">{{ t('wordNoReference') }}</option>
                <option v-for="language in languages" :key="language.id" :value="language.id">{{ language.title }}</option>
              </select>
            </label>
            <CandidateSearch :key="origin.languageId || ''" :disabled="!origin.languageId" :choices="wordsOf(origin)"
              :label="t('wordReferenceWord')" :context="originLabel(index, originIndex)" :selected-id="origin.wordId"
              @choose="origin.wordId = $event" @clear="origin.wordId = undefined" />
            <label>{{ t('wordOriginNote') }}
              <textarea :id="originFieldId(meaning, origin)" v-model="origin.note" data-field="origin-note" rows="2"
                :aria-label="originLabel(index, originIndex) + ' - ' + t('wordOriginNote')"
                :aria-invalid="originError(origin) ? 'true' : undefined" :aria-describedby="originError(origin) ? originFieldId(meaning, origin) + '-error' : undefined" />
              <p v-if="originError(origin)" :id="originFieldId(meaning, origin) + '-error'" role="alert" class="error-text">{{ t('wordOriginRequired') }}</p>
            </label>
            <div v-if="origin.languageId" :key="'selection-' + origin.languageId" v-full-selection class="full-selection" aria-hidden="true">
              <span>{{ languageTitles.get(origin.languageId) }}</span>
              <i v-if="origin.wordId" class="bi bi-chevron-right" />
              <span>{{ origin.wordId ? wordTitles.get(origin.wordId) : '' }}</span>
            </div>
          </div>
        </div>
        <CollectionAddButton v-if="meaning.etymologies.length" append :label="t('wordOriginAdd')" :context="t('wordMeaningTitle') + ' ' + (index + 1)" @click="addOrigin(meaning)" />
      </section>
      <CollectionAddButton v-if="meanings.length" append :label="t('wordMeaningAdd')" @click="addMeaning" />
    </template>
  </fieldset>
</template>

<style scoped>
.word-meaning { padding:.5rem 0;border-top:1px solid var(--color-border-base); }
.word-meaning-header,.word-origin-header { display:flex;gap:var(--space-action-gap);align-items:center;justify-content:space-between; }
.word-order-actions { display:flex;align-items:center;gap:var(--space-action-gap); }
.word-meaning-header h3,.word-origin-header h5 { margin:0;min-width:0;overflow-wrap:anywhere; }
.word-origin { border-top:1px solid var(--color-border-base);padding:.5rem 0;container-type:inline-size; }
.word-meanings label { display:block;font-weight:normal;margin-block:var(--space-field-group-gap); }
.origin-fields { position:relative;display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:clamp(.2rem,1vw,.7rem);align-items:start; }
.origin-fields > label,.origin-fields :deep(.candidate-search label) { margin:0;min-width:0;line-height:1.4;overflow-wrap:anywhere; }
.origin-fields :is(label,select,textarea) { width:100%;min-width:0; }
.origin-fields :deep(.candidate-field) { flex-wrap:wrap; }
.origin-fields :deep(.candidate-field input) { flex-basis:4rem; }
.full-selection { grid-column:1 / -1;display:flex;align-items:baseline;flex-wrap:wrap;column-gap:var(--space-action-gap);overflow-wrap:anywhere; }
.full-selection:not([data-clipped]) { position:absolute;inset-inline:0;height:0;visibility:hidden;overflow:hidden; }
@container (width < 32rem) {
  .origin-fields { grid-template-columns:1.15fr 1fr 1.25fr;--space-field-padding:.5rem min(1.25cqi,.75rem); }
  .origin-fields :deep(.candidate-field input) { flex-basis:7em; }
}
</style>
