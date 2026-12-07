<script setup lang="ts">
import type { AuthorNode } from '~/types/author';
import { pagesForChapter, joinChapterPages } from '@eternalia/contracts';
import { adminEditPath } from '~/utils/admin-node-route';
import { chapterPreviewHandoffKey, chapterRecoveryKey, type ChapterPreviewHandoff } from '~/utils/chapter-autosave';
const props = defineProps<{seriesId:string;chapterId:string}>();
const { t } = useUiLocale();
const { confirm: showConfirmation } = useAppDialog();
const handoff = useState<ChapterPreviewHandoff | null>(chapterPreviewHandoffKey, () => null);
const {data:auth, pending:authPending, refresh:refreshAuth} = await useFetch<{authenticated:boolean}>('/api/auth/me');
const {data:nodes, pending, error, refresh} = await useFetch<AuthorNode[]>('/api/admin/nodes',{immediate:!!auth.value?.authenticated,watch:[auth]});
async function reload() { await refreshAuth(); if (auth.value?.authenticated) await refresh(); }
onMounted(() => { void reload(); window.addEventListener('beforeunload', beforeUnload); });
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload));
const byId = computed(() => new Map((nodes.value ?? []).map(n => [n.id,n])));
const chapter = computed(() => byId.value.get(props.chapterId));
const valid = computed(() => {
  if (!auth.value?.authenticated || error.value || chapter.value?.kind !== 'chapter') return false;
  let n:AuthorNode|undefined = chapter.value; const seen = new Set<string>();
  while (n && !seen.has(n.id)) {
    if (n.kind === 'series') return n.id === props.seriesId;
    seen.add(n.id); n = n.parentId ? byId.value.get(n.parentId) : undefined;
  }
  return false;
});
const matched = computed(() => handoff.value?.seriesId === props.seriesId && handoff.value.nodeId === props.chapterId ? handoff.value : null);
const input = computed(() => valid.value ? matched.value?.input : null);
const pages = computed(() => input.value?.pages ?? (chapter.value ? pagesForChapter(chapter.value.draft) : []));
const source = computed(() => input.value ? joinChapterPages(input.value.pages) : chapter.value?.draft.body ?? '');
const editPath = computed(() => adminEditPath(props.seriesId,'chapter',props.chapterId));
function beforeUnload(event: BeforeUnloadEvent) {
  if (!matched.value?.input) return;
  event.preventDefault(); event.returnValue = '';
}
async function guardLeave(to: string, from: string) {
  if (to === from || to === editPath.value) return;
  const buffer = matched.value;
  if (!buffer) return;
  if (buffer.input && !await showConfirmation(t('studioUnsavedDiscard'))) return false;
  if (buffer.input && typeof sessionStorage !== 'undefined') {
    try { sessionStorage.removeItem(chapterRecoveryKey(buffer.nodeId)); } catch { /* storage unavailable */ }
  }
  handoff.value = null;
}
onBeforeRouteLeave((to,from) => guardLeave(to.path,from.path));
onBeforeRouteUpdate((to,from) => guardLeave(to.path,from.path));
</script>
<template>
  <ReaderPanel>
    <p v-if="authPending || (auth?.authenticated && pending)" role="status">{{ t('studioAuthChecking') }}</p>
    <p v-else-if="!auth?.authenticated">{{ t('studioLoginRequired') }}</p>
    <div v-else-if="error" role="alert">
      <p>{{ t('studioPreviewLoadFailed') }}</p>
      <button type="button" class="inline-action" @click="reload">{{ t('retry') }}</button>
    </div>
    <div v-else-if="valid && chapter">
      <PageTitle :title="t('studioDraftPreview')" />
      <p class="note">{{ t(input ? 'studioPreviewUnsaved' : 'studioPreviewSaved') }}</p>
      <h2>{{ input?.title ?? chapter.draft.title }}</h2>
      <RichContent :source="source" :pages="pages" paged />
      <NuxtLink :to="editPath" class="inline-action">{{ t('studioPreviewReturn') }}</NuxtLink>
    </div>
    <p v-else>{{ t('apiErrorNotFound') }}</p>
  </ReaderPanel>
</template>
