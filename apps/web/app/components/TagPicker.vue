<script setup lang="ts">
import AdminMasterCatalog from '~/components/AdminMasterCatalog.vue';
import { unresolvedTagLabel } from '~/utils/unresolved-tag-label';
interface TagEntry { id: string; group: string | null; name: string; order: number; seriesId?: string; }
const props = defineProps<{
  modelValue: string[]; catalog: TagEntry[]; seriesId?: string;
  resetKey: string | number; loadError?: boolean; loading?: boolean;
  refreshCatalog: () => Promise<void>;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>();
const { t, language } = useUiLocale();
const text = (ja: string, en: string) => language.value === 'en' ? en : ja;
const search = ref('');
const selectedTagId = ref('');
const availableTags = computed(() => {
  const query = search.value.trim().toLocaleLowerCase();
  const selected = new Set(props.modelValue);
  return props.catalog.filter(tag => !selected.has(tag.id) &&
    (!query || [tag.name, tag.group ?? ''].some(value => value.toLocaleLowerCase().includes(query))));
});
const catalogById = computed(() => new Map(props.catalog.map(tag => [tag.id, tag])));
function tagLabel(tag: TagEntry) {
  return tag.group ? tag.group + ' / ' + tag.name : tag.name;
}
const duplicateNames = computed(() => {
  const seen = new Set<string>(), duplicates = new Set<string>();
  for (const tag of props.catalog) {
    if (seen.has(tag.name)) duplicates.add(tag.name);
    seen.add(tag.name);
  }
  return duplicates;
});
function removeLabel(id: string, index: number) {
  const tag = catalogById.value.get(id);
  return (tag && duplicateNames.value.has(tag.name) ? tagLabel(tag) : selectedName(id, index)) + t('tipRemoveSuffix');
}
function selectedName(id: string, index: number) {
  return catalogById.value.get(id)?.name ??
    unresolvedTagLabel(index, language.value, !!props.loading, !!props.loadError);
}
function searchKey(event: KeyboardEvent) {
  if (!event.isComposing) event.preventDefault();
}
const canAdd = computed(() => availableTags.value.some(tag => tag.id === selectedTagId.value));
watch([() => props.resetKey, () => props.seriesId], () => { search.value = ''; selectedTagId.value = ''; });
watch(availableTags, tags => { if (!tags.some(tag => tag.id === selectedTagId.value)) selectedTagId.value = ''; });
function addTag() {
  if (!canAdd.value) return;
  emit('update:modelValue', [...props.modelValue, selectedTagId.value]);
  selectedTagId.value = '';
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
      <label>{{ text('タグを検索','Search tags') }}
        <input v-model="search" type="search" :aria-label="text('タグを検索','Search tags')" @keydown.enter="searchKey" />
      </label>
      <label>{{ text('タグを選択','Choose a tag') }}
        <select v-model="selectedTagId" :aria-label="text('タグを選択','Choose a tag')">
          <option value="">{{ t('tipSelect') }}</option>
          <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">{{ tagLabel(tag) }}</option>
        </select>
      </label>
      <button type="button" class="inline-action" :disabled="!canAdd" @click="addTag">{{ text('タグを追加','Add tag') }}</button>
      <button type="button" class="inline-action" :disabled="!seriesId || loading" @click="refreshCatalog()">{{ t('studioReload') }}</button>
    </div>
    <p v-if="loading" role="status" class="note">{{ t('loading') }}</p>
    <p v-else-if="loadError" role="alert" class="error-text">{{ text('タグマスタを取得できません。','Could not load tag catalog.') }}</p>
    <p v-else-if="!catalog.length" class="note">{{ text('選択できるタグがありません。','No tags are available.') }}</p>
    <p v-if="seriesId" class="note">
      <a :href="`/admin/series/${encodeURIComponent(seriesId)}/masters/tags`" aria-haspopup="dialog" @click.prevent="openManager">{{ t('tagMaster') }}</a>
    </p>
    <ul v-if="modelValue.length" class="tag-list">
      <li v-for="(id, index) in modelValue" :key="id">
        <small v-if="catalogById.get(id)?.group">{{ catalogById.get(id)?.group }} / </small>
        <span>{{ selectedName(id, index) }}</span>
        <button type="button" class="inline-action" :aria-label="removeLabel(id, index)" @click="removeTag(id)">{{ t('tipRemove') }}</button>
      </li>
    </ul>
    <Teleport v-if="managerOpen" to="body">
      <dialog ref="dialog" class="tag-management-dialog" :aria-label="t('tagMaster')" @cancel.prevent="requestClose">
        <div class="tag-management-actions">
          <button type="button" class="inline-action" :disabled="closing" autofocus @click="requestClose">{{ text('編集に戻る','Return to editor') }}</button>
        </div>
        <div class="tag-management-content" role="region" :aria-label="t('tagMaster')" tabindex="0">
          <Suspense>
            <AdminMasterCatalog ref="manager" type="tags" :series-id="seriesId" :inert="closing" />
            <template #fallback><p role="status">{{ t('loading') }}</p></template>
          </Suspense>
        </div>
      </dialog>
    </Teleport>
  </div>
</template>

<style scoped>
.tag-add { display:flex;align-items:end;gap:.5rem;flex-wrap:wrap; }
.tag-add label { display:block;flex:1;min-width:min(8rem, 100%); }
.tag-list { list-style:none;padding:0;display:flex;gap:.5rem;flex-wrap:wrap; }
.tag-list li { display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;overflow-wrap:anywhere; }
.tag-management-dialog { width:min(56rem,calc(100vw - 2rem));max-height:calc(100dvh - 2rem);overflow:hidden;padding:1rem;border:1px solid var(--color-border-base);border-radius:var(--radius-panel);background:var(--color-background-base);color:var(--color-text-base); }
.tag-management-dialog[open] { display:grid;grid-template-rows:auto minmax(0,1fr); }
.tag-management-content { min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain; }
.tag-management-dialog::backdrop { background:#0009; }
.tag-management-actions { display:flex;justify-content:flex-end;margin-bottom:.75rem; }
</style>
