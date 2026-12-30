<script setup lang="ts">
import type { AdminChapterPreview } from '@eternalia/contracts';
import { pagesForChapter, joinChapterPages } from '@eternalia/contracts';
import { adminEditPath, adminGridPath } from '~/utils/admin-node-route';
import { chapterPreviewHandoffKey, chapterRecoveryKey, type ChapterPreviewHandoff } from '~/utils/chapter-autosave';
const props = defineProps<{seriesId:string;chapterId:string}>();
const { t } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
const handoff = useState<ChapterPreviewHandoff | null>(chapterPreviewHandoffKey, () => null);
const {data:auth, pending:authPending, refresh:refreshAuth} = await useFetch<{authenticated:boolean}>('/api/auth/me');
const previewUrl = computed(() => '/api/admin/series/'+encodeURIComponent(props.seriesId)+'/chapters/'+encodeURIComponent(props.chapterId)+'/preview');
const {data:preview, pending, error, refresh} = await useFetch<{chapter:AdminChapterPreview|null}>(previewUrl,{immediate:!!auth.value?.authenticated,watch:[auth]});
async function reload() { await refreshAuth(); if (auth.value?.authenticated) await refresh(); }
onMounted(() => { void reload(); window.addEventListener('beforeunload', beforeUnload); });
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload));
const chapter = computed(() => preview.value?.chapter ?? null);
const valid = computed(() => !!auth.value?.authenticated && !error.value &&
  chapter.value?.chapterId === props.chapterId && chapter.value.seriesId === props.seriesId);
const matched = computed(() => handoff.value?.seriesId === props.seriesId && handoff.value.nodeId === props.chapterId ? handoff.value : null);
const input = computed(() => valid.value ? matched.value?.input : null);
const pages = computed(() => input.value?.pages ?? (chapter.value ? pagesForChapter(chapter.value.draft) : []));
const source = computed(() => input.value ? joinChapterPages(input.value.pages) : chapter.value?.draft.body ?? '');
const editPath = computed(() => adminEditPath(props.seriesId,'chapter',props.chapterId));
const previewBreadcrumbs = computed<Array<{label:string;to?:string}>>(() => {
  const items:Array<{label:string;to?:string}> = [{label:t('home'),to:'/'}];
  if (auth.value?.authenticated) {
    items.push({label:t('adminHome'),to:'/admin'},{label:t('studioKindSeries'),to:adminGridPath(null,'series')});
  }
  items.push({label:t('studioDraftPreview')});
  return items;
});
function beforeUnload(event: BeforeUnloadEvent) {
  if (!matched.value?.input) return;
  event.preventDefault(); event.returnValue = '';
}
async function guardLeave(to: string, from: string) {
  if (to === from || to === editPath.value) return;
  const buffer = matched.value;
  if (!buffer) return;
  if (buffer.input && !await showConfirmation(t('studioUnsavedDiscard'), undefined, 'discard')) return false;
  if (buffer.input && typeof sessionStorage !== 'undefined') {
    try { sessionStorage.removeItem(chapterRecoveryKey(buffer.nodeId)); } catch { /* storage unavailable */ }
  }
  handoff.value = null;
}
onBeforeRouteLeave((to,from) => guardLeave(to.path,from.path));
onBeforeRouteUpdate((to,from) => guardLeave(to.path,from.path));
</script>
<template>
  <ReaderDomainDetail v-if="valid&&chapter" :series-id="seriesId" :node-id="chapterId" kind="chapter"
    :preview="{title:input?.title??chapter.draft.title,source,pages,initialPage:matched?.page,returnTo:editPath,unsaved:!!input}" />
  <PageFrame v-else :items="previewBreadcrumbs">
    <PageTitle :title="t('studioDraftPreview')" />
    <p v-if="authPending || (auth?.authenticated && pending)" role="status">{{ t('studioAuthChecking') }}</p>
    <p v-else-if="!auth?.authenticated">{{ t('studioLoginRequired') }}</p>
    <div v-else-if="error" role="alert">
      <p>{{ t('studioPreviewLoadFailed') }}</p>
      <button type="button" class="inline-action action-primary" @click="reload">{{ t('retry') }}</button>
    </div>
    <p v-else>{{ t('apiErrorNotFound') }}</p>
  </PageFrame>
</template>
