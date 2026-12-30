<script setup lang="ts">
const { t } = useUiLocale();
const props = withDefaults(defineProps<{ source: string; pages?: string[]; paged?: boolean; initialPage?: number }>(), { paged: false, initialPage: 0 });
const pages = computed(() => props.pages ?? (props.paged ? props.source.split('[[page]]') : [props.source]));
const firstPage = () => Math.max(0, Math.min(props.initialPage, pages.value.length - 1));
const currentPage = ref(firstPage());
const upperControls = ref<{ reveal: (delta: -1 | 1) => void } | null>(null);
// Until Vue mounts, SSR must expose every page of a published chapter.
// Without JavaScript there is no working pager, so rendering just page one
// would make the remaining published content permanently unreachable.
const clientReady = ref(false);
onMounted(() => { clientReady.value = true; });
watch(() => [props.source, props.pages, props.initialPage], () => { currentPage.value = firstPage(); });
const displayed = computed(() => props.paged && clientReady.value
  ? [pages.value[currentPage.value] ?? ''] : pages.value);
async function move(delta: -1 | 1) {
  const target = Math.max(0, Math.min(pages.value.length - 1, currentPage.value + delta));
  if (target === currentPage.value) return;
  currentPage.value = target;
  await nextTick();
  upperControls.value?.reveal(delta);
}
</script>
<template>
  <div class="rich-content">
    <ReadingPageControls v-if="paged && clientReady && pages.length > 1" ref="upperControls"
      position="top" :current-page="currentPage" :page-count="pages.length" @move="move" />
    <section v-for="(page, pageIndex) in displayed" :key="paged && clientReady ? currentPage : pageIndex" class="rich-page">
      <p v-if="(!paged || !clientReady) && pages.length > 1" class="note">{{ t('readerPage') }} {{ pageIndex + 1 }} / {{ pages.length }}</p>
      <p class="rich-body">
        <RubyText :source="page" />
      </p>
    </section>
    <ReadingPageControls v-if="paged && clientReady && pages.length > 1"
      position="bottom" :current-page="currentPage" :page-count="pages.length" @move="move" />
  </div>
</template>
<style scoped>
.rich-page + .rich-page { border-top: 1px dashed var(--color-border-base); padding-top: 1.4rem; margin-top: 1.4rem; }
</style>
