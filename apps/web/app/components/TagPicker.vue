<script setup lang="ts">
import AdminMasterCatalog from '~/components/AdminMasterCatalog.vue';
import { unresolvedTagLabel } from '~/utils/unresolved-tag-label';
interface TagEntry { id: string; group: string | null; name: string; order: number; seriesId?: string; }
const props = defineProps<{
  purpose: 'tip'|'memo'; modelValue: string[]; catalog: TagEntry[]; seriesId?: string;
  resetKey: string | number; loadError?: boolean; loading?: boolean;
  refreshCatalog: () => Promise<void>;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>();
const { t, language } = useUiLocale();
const text = (ja: string, en: string) => language.value === 'en' ? en : ja;
const availableTags = computed(() => {
  const selected = new Set(props.modelValue);
  return props.catalog.filter(tag => tag.group===props.purpose && !selected.has(tag.id) && (!tag.seriesId || tag.seriesId === props.seriesId))
    .map(tag => ({ id: tag.id, title: tag.name }));
});
const catalogById = computed(() => new Map(props.catalog.filter(tag=>!tag.seriesId||tag.seriesId===props.seriesId).map(tag => [tag.id, tag])));
function selectedName(id: string, index: number) {
  return catalogById.value.get(id)?.name ??
    unresolvedTagLabel(index, language.value, !!props.loading, !!props.loadError);
}
function addTag(id: string) {
  if (availableTags.value.some(tag => tag.id === id)) emit('update:modelValue', [...props.modelValue, id]);
}
function removeTag(id: string) { emit('update:modelValue', props.modelValue.filter(value => value !== id)); }
const managerOpen = ref(false);
const closing = ref(false);
const dialog = ref<HTMLDialogElement | null>(null);
const manager = ref<InstanceType<typeof AdminMasterCatalog> | null>(null);
let opener: HTMLElement | null = null;
let scrollX = 0;
let scrollY = 0;
async function openManager(event: MouseEvent) {
  if (!props.seriesId || managerOpen.value) return;
  opener = event.currentTarget as HTMLElement;
  scrollX = window.scrollX; scrollY = window.scrollY;
  managerOpen.value = true;
  await nextTick();
  dialog.value?.showModal();
}
async function requestClose() {
  if (closing.value) return;
  closing.value = true;
  try {
    if (manager.value && !await manager.value.confirmLeaving()) return;
    // Keep the parent inert until the asynchronous catalog result has been rendered.
    await props.refreshCatalog();
    await nextTick();
    dialog.value?.close();
    managerOpen.value = false;
    await nextTick();
    opener?.focus({preventScroll:true});
    window.scrollTo({left:scrollX, top:scrollY, behavior:'instant'});
  } finally { closing.value = false; }
}
</script>

<template>
  <div class="tag-picker">
    <div class="tag-add">
      <CandidateSearch continuous :key="seriesId + '-' + resetKey" :choices="availableTags" :disabled="loading || !seriesId"
        :label="text('タグを検索','Search tags')" @choose="addTag" />
      <ActionButton :disabled="!seriesId || loading" :aria-label="text('タグ候補を再読込','Reload tag suggestions')"
        @click="refreshCatalog()">{{ t('studioReload') }}</ActionButton>
    </div>
    <p v-if="loading" role="status" class="note">{{ t('loading') }}</p>
    <p v-else-if="loadError" role="alert" class="error-text">{{ text('タグマスタを取得できません。','Could not load tag catalog.') }}</p>
    <p v-else-if="!availableTags.length" class="note">{{ text('選択できるタグがありません。','No tags are available.') }}</p>
    <p v-if="seriesId" class="note">
      <ActionButton :href="`/admin/series/${encodeURIComponent(seriesId)}/masters/tags`" aria-haspopup="dialog" icon :title="t('tagMaster')" :aria-label="t('tagMaster')" @click.prevent="openManager"><i class="bi bi-gear" aria-hidden="true" /></ActionButton>
    </p>
    <ul v-if="modelValue.length" class="tag-list">
      <li v-for="(id, index) in modelValue" :key="id">
        <span><i class="bi bi-tag" aria-hidden="true" />{{ selectedName(id, index) }}</span>
        <ActionButton icon :aria-label="selectedName(id, index) + text('を解除',' - Remove tag')" :title="t('tipRemove')" @click="removeTag(id)">
          <i class="bi bi-x-lg" aria-hidden="true" />
        </ActionButton>
      </li>
    </ul>
    <Teleport v-if="managerOpen" to="body">
      <dialog ref="dialog" class="tag-management-dialog" :aria-label="t('tagMaster')" @cancel.prevent="requestClose">
        <div class="tag-management-actions">
          <ActionButton :disabled="closing" autofocus @click="requestClose">{{ text('編集に戻る','Return to editor') }}</ActionButton>
        </div>
        <div class="tag-management-content" role="region" :aria-label="t('tagMaster')" tabindex="0">
          <Suspense>
            <AdminMasterCatalog ref="manager" type="tags" :purpose="purpose" :series-id="seriesId" :inert="closing" />
            <template #fallback><p role="status">{{ t('loading') }}</p></template>
          </Suspense>
        </div>
      </dialog>
    </Teleport>
  </div>
</template>

<style scoped>
.tag-add { display:flex;align-items:start;gap:.5rem;flex-wrap:wrap; }
.tag-add .candidate-search { display:block;flex:1;min-width:min(8rem, 100%); }
.tag-list { list-style:none;padding:0;display:flex;gap:.5rem;flex-wrap:wrap; }
.tag-list li { display:flex;align-items:center;gap:var(--space-action-gap);flex-wrap:wrap;overflow-wrap:anywhere; }
.tag-list .bi-tag { margin-inline-end:var(--space-action-gap); }
.tag-management-dialog { width:min(56rem,calc(100vw - 2rem));max-height:calc(100dvh - 2rem);overflow:hidden;padding:1rem;border:1px solid var(--color-border-base);border-radius:var(--radius-panel);background:var(--color-background-base);color:var(--color-text-base); }
.tag-management-dialog[open] { display:grid;grid-template-rows:auto minmax(0,1fr); }
.tag-management-content { min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain; }
.tag-management-dialog::backdrop { background:var(--color-backdrop); }
.tag-management-actions { display:flex;justify-content:flex-end;margin-bottom:.75rem; }
</style>
