<script setup lang="ts">
import ReaderEventDialog from '~/components/ReaderEventDialog.vue';
const eventDialog=ref<InstanceType<typeof ReaderEventDialog>|null>(null);
const {readerRoot}=useReaderScope();
import { richContentPlainText } from '~/utils/rich-content-tokenizer';
import type { ReaderNode, RecentReaderNode } from '~/types/reader';
const { t } = useUiLocale();
const { data: series, pending, error, refresh, clear: clearSeries } = await useReaderFetch<ReaderNode[]>('home',()=>readerRoot.value+'/series');
const { data: recent, pending: recentPending, error: recentError, refresh: refreshRecent, clear: clearRecent } =
  await useReaderFetch<RecentReaderNode[]>('home',()=>readerRoot.value+'/recent');
const { revalidating } = usePublicReaderRevalidation([
  { clear: clearSeries, refresh },
  { clear: clearRecent, refresh: refreshRecent },
]);
function contentLink(node: ReaderNode) {
  return '/jump/' + encodeURIComponent(node.id);
}
const kindNames = computed<Partial<Record<ReaderNode['kind'], string>>>(() => ({
  chapter: t('chapter'), tip: t('tip'), tipSection: t('tipSection'), word: t('word'),
  grammar: t('grammar'), event: t('event'),
}));
</script>

<template>
  <div>
    <ReaderPanel>
      <PageTitle :title="t('publishedSeries')">
        <template #actions><AuthorCreateLink kind="series" :label="t('studioNewSeries')" /></template>
      </PageTitle>
      <ReadingSkeleton v-if="revalidating || pending" :label="t('loading')" />
      <div v-else-if="error" role="alert">
        <p class="error-text">{{ t('seriesLoadError') }}</p>
        <ActionButton variant="solid" @click="refresh()">{{ t('retry') }}</ActionButton>
      </div>
      <ul v-else-if="series?.length" class="reader-list card-grid row row-cols-1 row-cols-md-2">
        <li v-for="item in series" :key="item.id" class="col">
          <CardLink :to="'/series/' + item.id" :title="item.content.title" :description="richContentPlainText(item.content.body??'')">
            <RecentUpdateDates :author-status="item.authorStatus" :public-since="item.publicSince" :published-at="item.publishedAt" />
          </CardLink>
        </li>
      </ul>
      <p v-else>{{ t('seriesEmpty') }}</p>
    </ReaderPanel>
    <ReaderPanel class="reader-panel-spaced">
      <h2 class="section-heading">{{ t('recent') }}</h2>
      <ReadingSkeleton v-if="revalidating || recentPending" :label="t('readerLoadingRecent')" />
      <div v-else-if="recentError" role="alert">
        <p class="error-text">{{ t('recentLoadError') }}</p>
        <ActionButton variant="solid" @click="refreshRecent()">{{ t('retry') }}</ActionButton>
      </div>
      <ol v-else-if="recent?.length" class="reader-list recent-list">
        <li v-for="item in recent" :key="item.id">
          <NuxtLink :to="contentLink(item)" :aria-haspopup="item.kind==='event'?'dialog':undefined"
            @click.capture="eventDialog?.show($event,item,item.seriesId)">{{ item.content.title }}</NuxtLink>
          <span class="note">
            <NuxtLink class="recent-series-link" :to="'/series/' + item.seriesId">{{ item.seriesTitle }}</NuxtLink>
            - {{ kindNames[item.kind] ?? item.kind }}
            <RecentUpdateDates :author-status="item.authorStatus" :public-since="item.publicSince" :published-at="item.publishedAt" />
          </span>
        </li>
      </ol>
      <p v-else>{{ t('recentEmpty') }}</p>
      <ReaderEventDialog v-if="!revalidating && recent?.length" ref="eventDialog" />
    </ReaderPanel>
  </div>
</template>

<style scoped>
 .reader-panel-spaced { margin-top: 1.2rem; }
.recent-list li { display:grid; gap:.35rem; padding:var(--space-card-padding); background:var(--color-background-soft); border:1px solid var(--color-border-base); border-radius:var(--radius-input); overflow-wrap:anywhere; }
.recent-list li > a { padding:0; background:transparent; border:0; text-decoration:underline; font-weight:650; }
.reader-list .recent-series-link {
  display: inline; padding: 0; border: 0; background: transparent;
  text-decoration: underline; border-radius: 0;
}
.reader-list .recent-series-link:hover { background: transparent; }
</style>
