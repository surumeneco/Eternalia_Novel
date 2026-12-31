<script setup lang="ts">
import type { ReaderNode } from '~/types/reader';
import { formatJstDisplay } from '~/utils/jst-publication-time';
const props = defineProps<{
  item: Pick<ReaderNode, 'publicSince'|'publishedAt'|'authorStatus'|'draftUpdatedAt'>;
  updateOnly?: boolean;
  tags?: readonly string[];
  highlight?: 'publication' | 'update' | 'both';
}>();
const { t, language } = useUiLocale();
const authorStatus = computed(() => props.item.authorStatus);
const dates = computed(() => [
  { key:'publication', className:'recent-public-start', icon:'bi-calendar-plus', label:t('readerPublicationDate'), at:props.updateOnly || authorStatus.value ? null : props.item.publicSince },
  { key:'update', className:'recent-public-update', icon:'bi-clock', label:t(authorStatus.value?'gridDraftUpdated':'readerPublishedUpdated'),
    at:authorStatus.value ? props.item.draftUpdatedAt : props.item.publishedAt },
].flatMap(date => {
  if (date.at == null) return [];
  const formatted = formatJstDisplay(date.at,language.value);
  return formatted ? [{...date, formatted, iso:new Date(date.at).toISOString()}] : [];
}));
</script>
<template>
  <span v-if="dates.length || tags?.length || authorStatus" class="recent-dates note">
    <PublicationStatus v-if="authorStatus" :value="authorStatus">{{ t(authorStatus==='private'?'pubPrivate':'studioUnpublished') }}</PublicationStatus>
    <span v-for="date in dates" :key="date.key" :class="date.className" :title="date.label">
      <i class="bi" :class="date.icon" aria-hidden="true" />
      <span class="visually-hidden">{{ date.label }}</span>
      <time :datetime="date.iso" :data-summary-date="highlight === 'both' || highlight === date.key ? date.key : undefined">{{ date.formatted }}</time>
    </span>
    <span v-if="tags?.length" class="reader-tags">
      <i class="bi bi-tag" aria-hidden="true" /><span class="visually-hidden">{{ t('readerTags') }}</span>
      <span>{{ tags.join(' ') }}</span>
    </span>
  </span>
</template>
<style scoped>
.recent-dates { display:flex; flex-wrap:wrap; gap:.25rem 1rem; font-size:var(--font-size-s); overflow-wrap:anywhere; margin-block:.35rem; }
.recent-dates > span { display:flex; gap:var(--space-action-gap); align-items:baseline; min-width:0; }
.reader-tags { flex-basis:100%; }
</style>
