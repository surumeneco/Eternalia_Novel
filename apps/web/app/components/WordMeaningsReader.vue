<script setup lang="ts">
import type { WordMeaning } from '@eternalia/contracts';

const { t } = useUiLocale();
const props = withDefaults(defineProps<{ serialized?: string; linkWords?: boolean }>(), {linkWords: true});
const meanings = computed<WordMeaning[]>(() => {
  if (!props.serialized) return [];
  try {
    const parsed: unknown = JSON.parse(props.serialized);
    return Array.isArray(parsed) ? parsed as WordMeaning[] : [];
  } catch { return []; }
});
</script>

<template>
  <section v-if="meanings.length" class="meaning-reader" :aria-label="t('readerWordMeanings')">
    <h2>{{ t('readerMeanings') }}</h2>
    <ol class="meaning-list" role="list">
      <li v-for="meaning in meanings" :key="meaning.id">
        <p class="meaning-line"><template v-if="meaning.partOfSpeech">[<span class="note meaning-class">{{ meaning.partOfSpeech }}</span>] </template><span class="meaning-definition"><RubyText :source="meaning.definition" /></span></p>
        <p v-if="meaning.etymologies.length" class="meaning-origins">
          <span>{{ t('readerEtymology') }}: </span><template v-for="(origin, index) in meaning.etymologies" :key="origin.id"><span v-if="index"> + </span><template v-if="origin.wordId"><NuxtLink v-if="props.linkWords" :to="'/jump/' + origin.wordId">{{ origin.wordTitle || t('readerEtymologyReference') }}</NuxtLink><span v-else>{{ origin.wordTitle || t('readerEtymologyReference') }}</span><span v-if="origin.note">({{ origin.note }})</span></template><template v-else>{{ origin.note || origin.languageTitle || t('readerEtymologyReference') }}</template></template>
        </p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.meaning-reader { margin:1.2rem 0; }
.meaning-list { list-style:none; padding-inline-start:0; }
.meaning-list > li { padding:.8rem 0;border-bottom:1px solid var(--color-border-base); }
.meaning-line { margin:0; overflow-wrap:anywhere; }
.meaning-definition { white-space:pre-wrap;overflow-wrap:anywhere; }
.meaning-origins { margin:.4rem 0 .2rem; overflow-wrap:anywhere; }
</style>
