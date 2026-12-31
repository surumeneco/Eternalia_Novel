<script setup lang="ts">
import TagPicker from '~/components/TagPicker.vue';
import type { AdminEditorNode } from '@eternalia/contracts';
import { parseTipTagIds, parseTipRelationIds } from '@eternalia/contracts';
const { t, language } = useUiLocale();

const props = defineProps<{
  selectedId?: string;
  parentId?: string;
  nodes: AdminEditorNode[];
  titleFor: (node: AdminEditorNode) => string;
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
  .filter((node): node is AdminEditorNode => !!node)
  .map(relatedChoice));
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
    !relationIds.value.includes(node.id) && belongsToSeries(node))
  .sort((a, b) => a.draft.title.localeCompare(b.draft.title, 'ja'))
  .map(relatedChoice));
function relatedChoice(node: AdminEditorNode) {
  const parent = node.parentId ? byId.value.get(node.parentId) : undefined;
  const category = parent ? props.titleFor(parent) : '';
  const title = props.titleFor(node);
  return { id: node.id, title, category, label: [category, title].filter(Boolean).join(' › ') };
}
function changeRelations(ids: string[]) {
  emit('update:relatedTipIds', JSON.stringify(ids));
}
function addRelated(id: string) {
  if (choices.value.some(node => node.id === id)) changeRelations([...relationIds.value, id]);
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
    <TagPicker purpose="tip" :model-value="tagIds" :catalog="tagCatalog" :series-id="seriesId"
      :reset-key="contextId" :load-error="tagLoadError" :loading="tagLoading" @update:model-value="changeTags" :refresh-catalog="refreshTagCatalog" />
    <slot name="sections" />
    <h3>{{ t('tipRelated') }}</h3>
    <CandidateSearch continuous :key="contextId" class="related-add" :choices="choices"
      :label="t('tipRelatedSearch')" @choose="addRelated" />
    <p v-if="!relatedNodes.length" class="note">{{ t('tipNoRelated') }}</p>
    <ol v-else class="related-list">
      <li v-for="(node, index) in relatedNodes" :key="node.id" :data-related-id="node.id">
        <div class="related-label">
          <small v-if="node.category">{{ node.category }}<i class="bi bi-chevron-right" aria-hidden="true" /></small><span>{{ node.title }}</span>
        </div>
        <div class="action-row">
          <ActionButton icon :disabled="index === 0" :aria-label="node.label + (language === 'en' ? ' - ' : '') + t('tipUpSuffix')" @click="moveRelated(index, -1)"><i class="bi bi-arrow-up" aria-hidden="true" /></ActionButton>
          <ActionButton icon :disabled="index === relatedNodes.length - 1" :aria-label="node.label + (language === 'en' ? ' - ' : '') + t('tipDownSuffix')" @click="moveRelated(index, 1)"><i class="bi bi-arrow-down" aria-hidden="true" /></ActionButton>
          <ActionButton icon :aria-label="node.label + (language === 'en' ? ' - Remove link' : 'との関連を解除')"
            :title="t('tipRemove')" @click="removeRelated(node.id)"><i class="bi bi-x-lg" aria-hidden="true" /></ActionButton>
        </div>
      </li>
    </ol>
    <p class="note">{{ t('tipPrivacyNote') }}</p>
  </section>
</template>

<style scoped>
.tip-links-editor { min-width:0;margin:1rem 0; }
.tip-links-editor > h3 { border-top:1px solid var(--color-border-base);padding-top:.5rem; }
.related-list { padding-inline-start:1.5rem; }
.related-label { min-width:0;overflow-wrap:anywhere; }
.bi-chevron-right { margin-inline:var(--space-action-gap); }
.related-list li { margin-block:.6rem;display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap; }
.action-row { display:flex;flex-wrap:wrap;gap:.25rem; }
</style>
