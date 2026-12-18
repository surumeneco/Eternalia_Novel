<script setup lang="ts">
import { useId } from 'vue';
import type { WordMeaning, WordEtymology } from '@eternalia/contracts';
import { wordClassInputPolicy } from '~/utils/word-class-input-policy';
import { moveLanguageClass as moveAdjacent } from '~/utils/language-class-order';
import AdjacentOrderButtons from './AdjacentOrderButtons.vue';
const { t } = useUiLocale();

type Choice = { id: string; title: string; parentId?: string | null };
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
  if (parseError.value || meanings.value.length >= 30) return;
  meanings.value.push({ id: crypto.randomUUID(), partOfSpeechId: '', definition: '', etymologies: [] });
}
function moveMeaning(index: number, direction: -1 | 1) {
  if (parseError.value) return;
  meanings.value = moveAdjacent(meanings.value, index, direction);
}
function addOrigin(meaning: WordMeaning) {
  if (meaning.etymologies.length >= 12) return;
  meaning.etymologies.push({ id: crypto.randomUUID(), note: '' });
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
</script>

<template>
  <fieldset class="word-meanings">
    <legend>{{ t('wordMeaningsLegend') }}</legend>
    <p class="note">{{ t('wordMeaningsNote') }}</p>
    <p v-if="parseError" class="error-text" role="alert">{{ parseError }}</p>
    <template v-else>
      <p v-if="!wordClasses.length" ref="posNotice" :id="posId + '-master'" class="note" :role="emptyClassError ? 'alert' : undefined">
        <span>{{ t('wordClassMasterEmpty') }}</span>
        <slot name="empty-class-action" />
      </p>
      <button type="button" class="inline-action" :disabled="meanings.length >= 30" @click="addMeaning">
        {{ t('wordMeaningAdd') }}
      </button>
      <p v-if="meanings.length >= 30" class="note">{{ t('wordMeaningLimit') }}</p>
      <section v-for="(meaning, index) in meanings" :key="meaning.id" class="word-meaning">
        <div class="word-meaning-header">
          <h3>{{ t('wordMeaningTitle') }} {{ index + 1 }}</h3>
          <div class="word-order-actions">
            <AdjacentOrderButtons :index="index" :count="meanings.length"
              :target-label="t('wordMeaningTitle') + ' ' + (index + 1)" @move="moveMeaning(index, $event)" />
            <button type="button" class="inline-action" @click="meanings.splice(index, 1)">{{ t('wordMeaningDelete') }}</button>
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
          <textarea v-model="meaning.definition" maxlength="2000" rows="3" />
        </label>
        <h4>{{ t('wordEtymologies') }}</h4>
        <button type="button" class="inline-action" :disabled="meaning.etymologies.length >= 12" @click="addOrigin(meaning)">
          {{ t('wordOriginAdd') }}
        </button>
        <p v-if="meaning.etymologies.length >= 12" class="note">{{ t('wordOriginLimit') }}</p>
        <div v-for="(origin, originIndex) in meaning.etymologies" :key="origin.id" class="word-origin">
          <div class="word-origin-header">
            <h5>{{ t('wordOriginTitle') }} {{ originIndex + 1 }}</h5>
            <div class="word-order-actions">
              <AdjacentOrderButtons :index="originIndex" :count="meaning.etymologies.length"
                :target-label="t('wordMeaningTitle') + ' ' + (index + 1) + ' ' + t('wordOriginTitle') + ' ' + (originIndex + 1)"
                @move="moveOrigin(meaning, originIndex, $event)" />
              <button type="button" class="inline-action" @click="removeOrigin(meaning, origin)">{{ t('wordOriginDelete') }}</button>
            </div>
          </div>
          <label>{{ t('wordReferenceLanguage') }}
            <select v-model="origin.languageId" :aria-invalid="originError(origin) ? 'true' : undefined" :aria-describedby="originError(origin) ? originFieldId(meaning, origin) + '-error' : undefined" @change="origin.wordId = undefined">
              <option value="">{{ t('wordNoReference') }}</option>
              <option v-for="language in languages" :key="language.id" :value="language.id">{{ language.title }}</option>
            </select>
          </label>
          <label>{{ t('wordReferenceWord') }}
            <select v-model="origin.wordId" :disabled="!origin.languageId">
              <option value="">{{ t('wordNoReference') }}</option>
              <option v-for="word in wordsOf(origin)" :key="word.id" :value="word.id">{{ word.title }}</option>
            </select>
          </label>
          <label>{{ t('wordOriginNote') }}
            <textarea :id="originFieldId(meaning, origin)" v-model="origin.note" maxlength="1000" rows="2" :aria-invalid="originError(origin) ? 'true' : undefined" :aria-describedby="originError(origin) ? originFieldId(meaning, origin) + '-error' : undefined" />
            <p v-if="originError(origin)" :id="originFieldId(meaning, origin) + '-error'" role="alert" class="error-text">{{ t('wordOriginRequired') }}</p>
          </label>
        </div>
        <button v-if="meaning.etymologies.length" type="button" class="inline-action" :disabled="meaning.etymologies.length >= 12" @click="addOrigin(meaning)">
          {{ t('wordOriginAdd') }}
        </button>
        <p v-if="meaning.etymologies.length >= 12" class="note">{{ t('wordOriginLimit') }}</p>
      </section>
      <button v-if="meanings.length" type="button" class="inline-action" :disabled="meanings.length >= 30" @click="addMeaning">
        {{ t('wordMeaningAdd') }}
      </button>
      <p v-if="meanings.length >= 30" class="note">{{ t('wordMeaningLimit') }}</p>
    </template>
  </fieldset>
</template>

<style scoped>
.word-meanings { min-width:0;margin:1rem 0;border:1px solid var(--color-border-base);border-radius:var(--radius-panel);padding:1rem; }
.word-meaning { padding:1rem 0;border-bottom:1px solid var(--color-border-base); }
.word-meaning-header,.word-origin-header { display:flex;gap:1rem;align-items:center;justify-content:space-between;flex-wrap:wrap; }
.word-order-actions { display:flex;align-items:center;flex-wrap:wrap;gap:var(--space-action-gap); }
.word-meaning-header h3,.word-origin-header h5 { margin:0; }
.word-origin { border-left:3px solid var(--color-concept-main);padding:.25rem .75rem;margin:.75rem 0; }
.word-meanings label { font-weight:normal;margin-block:var(--space-field-group-gap); }
</style>
