<script setup lang="ts">
import type { LanguageCharacter, LanguageWordClass } from '@eternalia/contracts';
import { useId } from 'vue';

const { t } = useUiLocale();
const props = defineProps<{ characters?: string; wordClasses?: string }>();
function readArray<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const decoded: unknown = JSON.parse(raw);
    return Array.isArray(decoded) ? decoded as T[] : [];
  } catch { return []; }
}
const symbols = computed(() => readArray<LanguageCharacter>(props.characters));
const classes = computed(() => readArray<LanguageWordClass>(props.wordClasses));
const selectedSymbolId = ref<string | null>(null);
const followingPanelId = useId();
const targets = computed(() => new Map(symbols.value.map((symbol, index) => [
  symbol.id, { id: symbol.id, glyph: symbol.glyph, index: index + 1 },
])));
const selectedTargets = computed(() => {
  const selected = symbols.value.find(symbol => symbol.id === selectedSymbolId.value);
  return selected?.nextIds.flatMap(id => {
    const target = targets.value.get(id);
    return target ? [target] : [];
  }) ?? [];
});
function toggleFollowing(id: string) {
  selectedSymbolId.value = selectedSymbolId.value === id ? null : id;
}
</script>

<template>
  <div class="language-profile">
    <section v-if="symbols.length">
      <h2>{{ t('readerCharacters') }}</h2>
      <div class="language-table-wrap" role="region" :aria-label="t('readerCharacters')" tabindex="0">
        <table class="language-table">
          <thead>
            <tr><th scope="col">{{ t('readerGlyph') }}</th><th scope="col">{{ t('readerFollowingChars') }}</th><th scope="col">{{ t('readerPronunciation') }}</th><th scope="col">{{ t('readerStartAllowed') }}</th><th scope="col">{{ t('readerEndAllowed') }}</th></tr>
          </thead>
          <tbody>
            <template v-for="(symbol, index) in symbols" :key="symbol.id">
              <tr>
                <th scope="row">{{ index + 1 }} {{ symbol.glyph }}</th>
                <td>
                  <button type="button" class="inline-action"
                    :aria-label="(index + 1) + ' ' + symbol.glyph + ' - ' + t('readerFollowingChars')"
                    :aria-expanded="selectedSymbolId === symbol.id"
                    :aria-controls="selectedSymbolId === symbol.id ? followingPanelId : undefined"
                    @click="toggleFollowing(symbol.id)">
                    <i class="bi" :class="selectedSymbolId === symbol.id ? 'bi-chevron-down' : 'bi-chevron-right'" aria-hidden="true" />
                    {{ t('readerFollowingChars') }} ({{ symbol.nextIds.filter(id => targets.has(id)).length }})</button>
                </td>
                <td :data-label="t('readerPronunciation')">{{ symbol.pronunciation || '—' }}</td>
                <td :data-label="t('readerStartAllowed')">{{ symbol.canStart ? t('readerYes') : t('readerNo') }}</td>
                <td :data-label="t('readerEndAllowed')">{{ symbol.canEnd ? t('readerYes') : t('readerNo') }}</td>
              </tr>
              <tr v-if="selectedSymbolId === symbol.id" class="language-following-row">
                <td colspan="5">
                  <section :id="followingPanelId" class="reader-following-panel" :aria-label="t('readerFollowingChars')">
                    <h3 class="reader-following-label">{{ index + 1 }} {{ symbol.glyph }} - {{ t('readerFollowingChars') }}</h3>
                    <ul v-if="selectedTargets.length" class="reader-following-list">
                      <li v-for="target in selectedTargets" :key="target.id" class="reader-following-target">{{ target.index }} {{ target.glyph }}</li>
                    </ul>
                    <p v-else>—</p>
                  </section>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>
    <section v-if="classes.length">
      <h2>{{ t('readerWordClasses') }}</h2>
      <dl class="language-classes">
        <div v-for="entry in classes" :key="entry.id">
          <dt>{{ entry.name }}</dt>
          <dd>{{ entry.description }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.language-profile section { margin:1.5rem 0; }
.language-table-wrap { width:100%;max-width:100%;overflow-x:auto;container-type:inline-size; }
.language-table { border-collapse:collapse;width:100%; }
.language-table th,.language-table td { padding:.55rem .7rem;text-align:start;border-bottom:1px solid var(--color-border-base);vertical-align:top; }
.language-table th,.language-table td { overflow-wrap:anywhere; }
.reader-following-panel {
  position:sticky;inset-inline-start:0;max-inline-size:calc(100cqi - 1.4rem);
  overflow-wrap:anywhere;margin:0;
}
.reader-following-label { font-size:var(--font-size-m);margin:0 0 .5rem; }
.reader-following-list { display:flex;flex-wrap:wrap;gap:.35rem 1rem;list-style:none;margin:0;padding:0; }
.reader-following-target { max-width:100%; }
.language-classes > div { margin:0 0 1rem; }
.language-classes dt { font-weight:700; }
.language-classes dd { white-space:pre-wrap;margin:.2rem 0;overflow-wrap:anywhere; }
@container (max-width:35rem) {
  .language-table thead { position:absolute;clip-path:inset(50%);height:1px;width:1px;overflow:hidden; }
  .language-table,.language-table tbody { display:block; }
  .language-table tbody tr { display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);align-items:center;border-bottom:1px solid var(--color-border-base); }
  .language-table :is(th,td) { padding:.25rem;border:0; }
  .language-table td[data-label],.language-table td[colspan] { grid-column:1/-1; }
  .language-table td[data-label]::before { content:attr(data-label) " ";font-weight:700; }
  .language-table button { max-width:100%;overflow-wrap:anywhere;white-space:normal; }
}
</style>
