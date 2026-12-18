<script setup lang="ts">
import TagPicker from '~/components/TagPicker.vue';
import type { AdminEditorNode } from '@eternalia/contracts';
import { parseTipTagIds, parseTipRelationIds, referenceMatches, referenceNeedle } from '@eternalia/contracts';
const { t, language } = useUiLocale();

const props = defineProps<{
  selectedId?: string;
  parentId?: string;
  nodes: AdminEditorNode[];
  tags: string;
  relatedTipIds: string;
}>();
const emit = defineEmits<{
  'update:tags': [value: string];
  'update:relatedTipIds': [value: string];
}>();
interface TagMaster { id: string; seriesId: string; group: string | null; name: string; order: number; }
const tagCatalog = ref<TagMaster[]>([]);
const tagLoadError = ref(false);
const tagLoading = ref(true);
let tagRequestGeneration = 0;
async function refreshTagCatalog() {
  const id = seriesId.value;
  const generation = ++tagRequestGeneration;
  tagLoading.value = !!id;
  if (!id) return;
  try {
    const catalog = await $fetch<TagMaster[]>(`/api/admin/series/${encodeURIComponent(id)}/masters/tags`);
    if (generation !== tagRequestGeneration || seriesId.value !== id) return;
    if (catalog.some(tag => tag.seriesId !== id)) {
      tagLoadError.value = true;
      return;
    }
    tagCatalog.value = catalog;
    tagLoadError.value = false;
  } catch {
    if (generation === tagRequestGeneration && seriesId.value === id) tagLoadError.value = true;
  } finally {
    if (generation === tagRequestGeneration && seriesId.value === id) tagLoading.value = false;
  }
}
const selectedRelatedId = ref('');
const relatedQuery = ref('');
const relatedNeedle = computed(() => referenceNeedle(relatedQuery.value));
const byId = computed(() => new Map(props.nodes.map(node => [node.id, node])));
// Creation has a category context before a Tip ID exists.
const contextId = computed(() => props.selectedId ?? props.parentId ?? '');
function parseOrEmpty<T>(raw: string, parse: (raw: string) => T[]): T[] {
  try { return parse(raw); } catch { return []; }
}
const tagIds = computed(() => parseOrEmpty(props.tags || '[]', parseTipTagIds));
function changeTags(ids: string[]) { emit('update:tags', JSON.stringify(ids)); }
const relationIds = computed(() => parseOrEmpty(props.relatedTipIds || '[]', parseTipRelationIds));
const relatedNodes = computed(() => relationIds.value
  .map(id => byId.value.get(id))
  .filter((node): node is AdminEditorNode => !!node));
const seriesId = computed(() => {
  let node = byId.value.get(contextId.value);
  const seen = new Set<string>();
  while (node && !seen.has(node.id)) {
    if (node.kind === 'series') return node.id;
    seen.add(node.id);
    node = node.parentId ? byId.value.get(node.parentId) : undefined;
  }
  return '';
});
onMounted(() => watch(seriesId, () => {
  tagCatalog.value = [];
  tagLoadError.value = false;
  void refreshTagCatalog();
}, { immediate: true, flush: 'sync' }));
function belongsToSeries(node: AdminEditorNode): boolean {
  const seen = new Set<string>();
  let current: AdminEditorNode | undefined = node;
  while (current && !seen.has(current.id)) {
    if (current.kind === 'series') return current.id === seriesId.value;
    seen.add(current.id);
    current = current.parentId ? byId.value.get(current.parentId) : undefined;
  }
  return false;
}
const choices = computed(() => props.nodes
  .filter(node => node.kind === 'tip' && node.id !== props.selectedId &&
    !relationIds.value.includes(node.id) && belongsToSeries(node) &&
    referenceMatches([node.draft.title, categoryTitle(node)], relatedNeedle.value))
  .sort((a, b) => a.draft.title.localeCompare(b.draft.title, 'ja')));
watch(contextId, () => { selectedRelatedId.value = ''; relatedQuery.value = ''; });
watch(choices, rows => {
  if (!rows.some(node => node.id === selectedRelatedId.value)) selectedRelatedId.value = '';
});
function preventSearchSubmit(event: KeyboardEvent) {
  if (!event.isComposing) event.preventDefault();
}
function categoryTitle(node: AdminEditorNode): string {
  return node.parentId ? byId.value.get(node.parentId)?.draft.title ?? '' : '';
}
const canAddRelated = computed(() => relationIds.value.length < 30 && choices.value.some(node => node.id === selectedRelatedId.value));
function changeRelations(ids: string[]) {
  emit('update:relatedTipIds', JSON.stringify(ids));
}
function addRelated() {
  if (!canAddRelated.value) return;
  changeRelations([...relationIds.value, selectedRelatedId.value]);
  selectedRelatedId.value = '';
}
function moveRelated(index: number, direction: -1 | 1) {
  const next = [...relationIds.value];
  const other = index + direction;
  if (other < 0 || other >= next.length) return;
  [next[index], next[other]] = [next[other]!, next[index]!];
  changeRelations(next);
}
function removeRelated(id: string) {
  changeRelations(relationIds.value.filter(item => item !== id));
}
</script>

<template>
  <section class="tip-links-editor" :aria-label="t('tipLinksAria')">
    <h3>{{ t('tipTags') }}</h3>
    <TagPicker :model-value="tagIds" :catalog="tagCatalog" :series-id="seriesId"
      :reset-key="contextId" :load-error="tagLoadError" :loading="tagLoading" @update:model-value="changeTags" :refresh-catalog="refreshTagCatalog" />
    <slot name="sections" />
    <h3>{{ t('tipRelated') }}</h3>
    <label class="related-search">{{ t('tipRelatedSearch') }}
      <input type="search" v-model="relatedQuery" @keydown.enter="preventSearchSubmit" />
    </label>
    <p v-if="relatedNeedle && !choices.length" class="note" role="status">{{ t('tipRelatedNoMatches') }}</p>
    <div class="related-add">
      <label>{{ t('tipSameSeries') }}
        <select v-model="selectedRelatedId">
          <option value="">{{ t('tipSelect') }}</option>
          <option v-for="node in choices" :key="node.id" :value="node.id">{{ categoryTitle(node) }} / {{ node.draft.title }}</option>
        </select>
      </label>
      <button class="inline-action" type="button" :disabled="!canAddRelated" @click="addRelated">{{ t('tipAddRelated') }}</button>
    </div>
    <p v-if="relationIds.length >= 30" class="note">{{ language === 'en' ? 'Up to 30 related settings can be selected.' : '関連設定は30件まで選択できます。' }}</p>
    <p v-if="!relatedNodes.length" class="note">{{ t('tipNoRelated') }}</p>
    <ol v-else class="related-list">
      <li v-for="(node, index) in relatedNodes" :key="node.id">
        <div class="related-label"><small>{{ categoryTitle(node) }} / </small><span>{{ node.draft.title }}</span></div>
        <div class="action-row">
          <button class="inline-action action-icon" type="button" :disabled="index === 0" :aria-label="node.draft.title + t('tipUpSuffix')" @click="moveRelated(index, -1)"><i class="bi bi-arrow-up" aria-hidden="true" /></button>
          <button class="inline-action action-icon" type="button" :disabled="index === relatedNodes.length - 1" :aria-label="node.draft.title + t('tipDownSuffix')" @click="moveRelated(index, 1)"><i class="bi bi-arrow-down" aria-hidden="true" /></button>
          <button class="inline-action" type="button" :aria-label="node.draft.title + t('tipRemoveSuffix')" @click="removeRelated(node.id)">{{ t('tipRemove') }}</button>
        </div>
      </li>
    </ol>
    <p class="note">{{ t('tipPrivacyNote') }}</p>
  </section>
</template>

<style scoped>
.tip-links-editor { border:1px solid var(--color-border-base);border-radius:var(--radius-panel);padding:1rem;margin:1rem 0; }
.tip-links-editor label { display:block;flex:1;min-width:0; }
.related-search { margin-block-end:.5rem; }
.related-add { display:flex;align-items:end;gap:.5rem;flex-wrap:wrap; }
.related-list { padding-inline-start:1.5rem; }
.related-label { min-width:0;overflow-wrap:anywhere; }
.related-list li { margin-block:.6rem;display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap; }
.action-row { display:flex;flex-wrap:wrap;gap:.25rem; }
</style>
