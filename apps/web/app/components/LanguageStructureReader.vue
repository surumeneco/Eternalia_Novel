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
            <tr><th scope="col">{{ t('readerGlyph') }}</th><th scope="col">{{ t('readerPronunciation') }}</th><th scope="col">{{ t('readerStartAllowed') }}</th><th scope="col">{{ t('readerEndAllowed') }}</th><th scope="col">{{ t('readerFollowingChars') }}</th></tr>
          </thead>
          <tbody>
            <template v-for="(symbol, index) in symbols" :key="symbol.id">
              <tr>
                <th scope="row">{{ index + 1 }} {{ symbol.glyph }}</th>
                <td>{{ symbol.pronunciation || '—' }}</td>
                <td>{{ symbol.canStart ? t('readerYes') : t('readerNo') }}</td>
                <td>{{ symbol.canEnd ? t('readerYes') : t('readerNo') }}</td>
                <td>
                  <button type="button" class="inline-action"
                    :aria-label="(index + 1) + ' ' + symbol.glyph + ': ' + t('readerFollowingChars')"
                    :aria-expanded="selectedSymbolId === symbol.id"
                    :aria-controls="selectedSymbolId === symbol.id ? followingPanelId : undefined"
                    @click="toggleFollowing(symbol.id)">{{ t('readerDetails') }} ({{ symbol.nextIds.filter(id => targets.has(id)).length }})</button>
                </td>
              </tr>
              <tr v-if="selectedSymbolId === symbol.id" class="language-following-row">
                <td colspan="5">
                  <section :id="followingPanelId" class="reader-following-panel" :aria-label="t('readerFollowingChars')">
                    <h3 class="reader-following-label">{{ index + 1 }} {{ symbol.glyph }} — {{ t('readerFollowingChars') }}</h3>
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
.language-table { border-collapse:collapse;min-width:35rem;width:100%; }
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
</style>
