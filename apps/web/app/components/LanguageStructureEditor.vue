<script setup lang="ts">
import { useId } from 'vue';
import type { LanguageCharacter, LanguageWordClass } from '@eternalia/contracts';
import { moveLanguageClass as moveAdjacent } from '~/utils/language-class-order';
import AdjacentOrderButtons from './AdjacentOrderButtons.vue';
const { t, language } = useUiLocale();

const props = defineProps<{ characters: string; wordClasses: string }>();
const emit = defineEmits<{
  'update:characters': [value: string];
  'update:wordClasses': [value: string];
}>();
const symbols = ref<LanguageCharacter[]>([]);
const selectedSymbolId = ref<string | null>(null);
function characterLabel(symbol: LanguageCharacter, index: number) {
  return t('langCharacterTitle') + ' ' + (index + 1) + (symbol.glyph ? ' ' + symbol.glyph : '');
}
const classes = ref<LanguageWordClass[]>([]);
const symbolsError = ref(false);
const classesError = ref(false);
const validationRequested = ref(false);
const fieldPrefix = useId();
const glyphId = (id: string) => fieldPrefix + '-glyph-' + id;
const classId = (id: string) => fieldPrefix + '-class-' + id;
function duplicates(values: string[]) {
  const seen = new Set<string>(), repeated = new Set<string>();
  for (const raw of values) {
    const value = raw.trim();
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return repeated;
}
const repeatedGlyphs = computed(() => duplicates(symbols.value.map(s => s.glyph)));
const repeatedNames = computed(() => duplicates(classes.value.map(c => c.name)));
const glyphError = (s: LanguageCharacter) => validationRequested.value && (!s.glyph.trim() || repeatedGlyphs.value.has(s.glyph.trim()));
const classError = (c: LanguageWordClass) => validationRequested.value && (!c.name.trim() || repeatedNames.value.has(c.name.trim()));
async function validateRequiredFields(): Promise<boolean> {
  validationRequested.value = true;
  const symbol = symbolsError.value ? undefined : symbols.value.find(glyphError);
  const entry = classesError.value ? undefined : classes.value.find(classError);
  validationRequested.value = !!(symbol || entry);
  if (!symbol && !entry) return true;
  await nextTick();
  document.getElementById(symbol ? glyphId(symbol.id) : classId(entry!.id))?.focus();
  return false;
}
defineExpose({ validateRequiredFields });
watch(() => props.characters, raw => {
  try {
    const decoded: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(decoded)) throw new Error('not array');
    symbols.value = decoded as LanguageCharacter[];
    if (!symbols.value.some(symbol => symbol.id === selectedSymbolId.value)) {
      selectedSymbolId.value = symbols.value[0]?.id ?? null;
    }
    symbolsError.value = false;
  } catch { symbolsError.value = true; }
}, { immediate: true });
watch(() => props.wordClasses, raw => {
  try {
    const decoded: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(decoded)) throw new Error('not array');
    classes.value = decoded as LanguageWordClass[];
    classesError.value = false;
  } catch { classesError.value = true; }
}, { immediate: true });
watch(symbols, value => {
  if (!symbolsError.value) {
    const encoded = JSON.stringify(value);
    if (encoded !== props.characters) emit('update:characters', encoded);
  }
}, { deep: true });
watch(classes, value => {
  if (!classesError.value) {
    const encoded = JSON.stringify(value);
    if (encoded !== props.wordClasses) emit('update:wordClasses', encoded);
  }
}, { deep: true });
function addSymbol() {
  if (symbolsError.value) return;
  const symbol: LanguageCharacter = {
    id: crypto.randomUUID(), glyph: '', pronunciation: '', canStart: true, canEnd: true, nextIds: [],
  };
  symbols.value.push(symbol);
  if (!selectedSymbolId.value) selectedSymbolId.value = symbol.id;
}
function moveSymbol(index: number, direction: -1 | 1) {
  if (symbolsError.value) return;
  symbols.value = moveAdjacent(symbols.value, index, direction);
}
function removeSymbol(id: string) {
  const index = symbols.value.findIndex(item => item.id === id);
  symbols.value = symbols.value.filter(item => item.id !== id);
  for (const item of symbols.value) item.nextIds = item.nextIds.filter(value => value !== id);
  if (selectedSymbolId.value === id) {
    selectedSymbolId.value = symbols.value[Math.min(index, symbols.value.length - 1)]?.id ?? null;
  }
}
function toggleFollowing(source: LanguageCharacter, nextId: string) {
  source.nextIds = source.nextIds.includes(nextId)
    ? source.nextIds.filter(id => id !== nextId) : [...source.nextIds, nextId];
}
function addClass() {
  if (classesError.value) return;
  classes.value.push({ id: crypto.randomUUID(), name: '', description: '' });
}
function moveClass(index: number, direction: -1 | 1) {
  if (classesError.value) return;
  classes.value = moveAdjacent(classes.value, index, direction);
}
</script>

<template>
  <div class="language-structure">
    <fieldset>
      <legend>{{ t('langCharactersLegend') }}</legend>
      <p class="note">{{ t('langCharactersNote') }}</p>
      <p v-if="symbolsError" role="alert" class="error-text">{{ t('langCharacterParseError') }}</p>
      <template v-else>
        <button type="button" class="inline-action" @click="addSymbol">
          {{ t('langAddCharacter') }}
        </button>
        <div v-if="symbols.length" class="management-table-scroll character-table-scroll" tabindex="0" role="region" :aria-label="t('langCharactersLegend')">
          <table class="management-table character-table">
            <thead>
              <tr>
                <th scope="col">{{ t('langCharacterTitle') }}</th>
                <th scope="col">{{ t('langGlyph') }}</th>
                <th scope="col">{{ t('langPronunciation') }}</th>
                <th scope="col">{{ t('langCanStart') }}</th>
                <th scope="col">{{ t('langCanEnd') }}</th>
                <th scope="col">{{ t('langFollowingShort') }}</th>
                <th scope="col">{{ t('langCharacterActions') }}</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="(symbol, index) in symbols" :key="symbol.id">
                <tr class="symbol-entry">
                  <th scope="row">{{ index + 1 }}</th>
                  <td><input :id="glyphId(symbol.id)" :aria-invalid="glyphError(symbol) ? 'true' : undefined" :aria-describedby="glyphError(symbol) ? glyphId(symbol.id) + '-error' : undefined" @invalid.prevent="validateRequiredFields()" v-model="symbol.glyph" data-field="glyph" :aria-label="t('langGlyph') + ' ' + (index + 1)" required /><p v-if="glyphError(symbol)" :id="glyphId(symbol.id) + '-error'" role="alert" class="error-text">{{ symbol.glyph.trim() ? (language==='en' ? 'This character already exists in this language.' : 'この言語には同じ字形の文字があります。') : t('studioRequiredField').replace('{field}', t('langGlyph')) }}</p></td>
                  <td><input v-model="symbol.pronunciation" data-field="pronunciation" :aria-label="t('langPronunciation') + ' ' + (index + 1)" /></td>
                  <td><input v-model="symbol.canStart" type="checkbox" :aria-label="characterLabel(symbol,index) + ': ' + t('langCanStart')" /></td>
                  <td><input v-model="symbol.canEnd" type="checkbox" :aria-label="characterLabel(symbol,index) + ': ' + t('langCanEnd')" /></td>
                  <td>
                    <button type="button" class="inline-action" :aria-expanded="selectedSymbolId === symbol.id"
                      :aria-controls="selectedSymbolId === symbol.id ? 'following-' + symbol.id : undefined"
                      :aria-label="characterLabel(symbol,index) + ': ' + t('langFollowing') + ' (' + symbol.nextIds.length + ')'"
                      @click="selectedSymbolId = symbol.id">{{ t('langFollowingShort') }} ({{ symbol.nextIds.length }})</button>
                  </td>
                  <td>
                    <div class="class-order-actions">
                      <AdjacentOrderButtons :index="index" :count="symbols.length"
                        :target-label="characterLabel(symbol,index)" @move="moveSymbol(index, $event)" />
                      <button type="button" class="inline-action" @click="removeSymbol(symbol.id)">{{ t('langCharacterDelete') }}</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="selectedSymbolId === symbol.id" class="character-following-row">
                  <td colspan="7">
                    <fieldset :id="'following-' + symbol.id" class="following">
                      <legend>{{ characterLabel(symbol,index) }}: {{ t('langFollowing') }}</legend>
                      <div class="following-grid">
                        <label v-for="(target, targetIndex) in symbols" :key="target.id">
                          <input type="checkbox" :checked="symbol.nextIds.includes(target.id)" @change="toggleFollowing(symbol, target.id)" />
                          {{ targetIndex + 1 }} {{ target.glyph || t('langEmptyGlyph') }}
                        </label>
                      </div>
                    </fieldset>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <button v-if="symbols.length" type="button" class="inline-action" @click="addSymbol">
          {{ t('langAddCharacter') }}
        </button>
      </template>
    </fieldset>
    <fieldset>
      <legend>{{ t('langWordClassMaster') }}</legend>
      <p v-if="classesError" role="alert" class="error-text">{{ t('langWordClassParseError') }}</p>
      <template v-else>
        <button type="button" class="inline-action" @click="addClass">{{ t('langAddClass') }}</button>
        <section v-for="(entry, index) in classes" :key="entry.id" class="symbol-entry">
          <div class="entry-heading">
            <h3>{{ t('langWordClassTitle') }} {{ index + 1 }}</h3>
            <div class="class-order-actions">
              <AdjacentOrderButtons :index="index" :count="classes.length"
                :target-label="entry.name || (t('langWordClassTitle') + ' ' + (index + 1))"
                @move="moveClass(index, $event)" />
              <button type="button" class="inline-action" @click="classes.splice(index, 1)">{{ t('langWordClassDelete') }}</button>
            </div>
          </div>
          <label>{{ t('langWordClassName') }}<input :id="classId(entry.id)" :aria-invalid="classError(entry) ? 'true' : undefined" :aria-describedby="classError(entry) ? classId(entry.id) + '-error' : undefined" @invalid.prevent="validateRequiredFields()" v-model="entry.name" data-field="class-name" required /></label>
          <p v-if="classError(entry)" :id="classId(entry.id) + '-error'" role="alert" class="error-text">{{ entry.name.trim() ? (language==='en' ? 'This part of speech already exists in this language.' : 'この言語には同名の品詞があります。') : t('studioRequiredField').replace('{field}', t('langWordClassName')) }}</p>
          <label>{{ t('langDescription') }}<textarea v-model="entry.description" data-field="description" rows="2" /></label>
        </section>
        <button v-if="classes.length" type="button" class="inline-action" @click="addClass">{{ t('langAddClass') }}</button>
      </template>
    </fieldset>
  </div>
</template>

<style scoped>
.language-structure { min-width:0; }
.language-structure > fieldset { min-width:0;border:1px solid var(--color-border-base);border-radius:var(--radius-panel);padding:1rem;margin:1rem 0; }
.symbol-entry { padding:1rem 0;border-bottom:1px solid var(--color-border-base); }
.entry-heading { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem; }
.class-order-actions { display:flex;align-items:center;flex-wrap:wrap;gap:var(--space-action-gap); }
.entry-heading h3 { margin:0; }
.language-structure label:has(> input:not([type])),.language-structure label:has(> textarea) { margin-block:var(--space-field-group-gap); }
.following-grid { display:flex;flex-wrap:wrap;gap:.5rem 1rem; }
.following-grid label { display:flex;gap:.35rem;align-items:center;margin:.4rem 0;font-weight:normal;max-width:100%;overflow-wrap:anywhere; }
.character-table input[type=checkbox],.following-grid input { width:auto;margin:0; }
.following { min-width:0;margin:.6rem 0;padding:.65rem;border:1px solid var(--color-border-base); }
.character-table-scroll { container-type:inline-size; }
.character-table { min-width:40rem; }
.character-table input:not([type]) { min-width:6rem; }
.character-table .class-order-actions { flex-wrap:nowrap; }
.character-table .following { position:sticky;inset-inline-start:0;max-inline-size:calc(100cqi - 2 * var(--space-table-cell-padding));overflow-wrap:anywhere; }
.character-table .following legend { max-width:100%;overflow-wrap:anywhere; }
</style>
