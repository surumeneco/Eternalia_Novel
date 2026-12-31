<script setup lang="ts">
import AdjacentOrderButtons from './AdjacentOrderButtons.vue';
const { t } = useUiLocale();
interface Preset { title: string; body: string }
interface EditablePreset { key: number; value: Preset }

const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const rows = shallowRef<EditablePreset[] | null>(null);
const list = ref<HTMLOListElement | null>(null);
const addButton = ref<{ focus: () => void } | null>(null);
const collapsed = reactive(new Set<number>());
const groupId = useId();
const rowLabel = (preset: EditablePreset, index: number) =>
  [t('presetName') + ' ' + (index + 1), preset.value.title].filter(Boolean).join(' - ');
let nextKey = 0;
const row = (value: Preset): EditablePreset => ({ key: nextKey++, value });
const encode = (items: EditablePreset[]) => JSON.stringify(items.map(item => item.value));
watch(() => props.modelValue, raw => {
  try {
    const parsed: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed) ||
      !parsed.every(item => item && typeof item === 'object' &&
        typeof item.title === 'string' && (item.body == null || typeof item.body === 'string'))) {
      rows.value = null;
      return;
    }
    // Parent echo of our own edit preserves UI-only identity. A genuinely
    // different external value starts a new edit snapshot.
    if (rows.value && encode(rows.value) === JSON.stringify(parsed)) return;
    collapsed.clear();
    rows.value = parsed.map(item => row({ title: item.title, body: item.body ?? '' }));
  } catch {
    rows.value = null;
  }
}, { immediate: true });
function commit(items: EditablePreset[]) {
  rows.value = items;
  emit('update:modelValue', encode(items));
}
async function add() {
  if (!rows.value) return;
  commit([...rows.value, row({ title: '', body: '' })]);
  await nextTick();
  list.value?.lastElementChild?.querySelector<HTMLInputElement>('input')?.focus();
}
async function remove(index: number) {
  if (!rows.value || !rows.value[index]) return;
  collapsed.delete(rows.value[index]!.key);
  const next = rows.value.filter((_, i) => i !== index);
  commit(next);
  const neighbor = next[Math.min(index, next.length - 1)];
  if (neighbor) collapsed.delete(neighbor.key);
  await nextTick();
  if (!next.length) addButton.value?.focus();
  else list.value?.children.item(Math.min(index, next.length - 1))?.querySelector<HTMLInputElement>('input')?.focus();
}
function move(index: number, direction: number) {
  if (!rows.value) return;
  const target = index + direction;
  if (target < 0 || target >= rows.value.length) return;
  const next = [...rows.value];
  [next[index], next[target]] = [next[target]!, next[index]!];
  commit(next);
}
function edit(index: number, field: keyof Preset, event: Event) {
  if (!rows.value || !rows.value[index]) return;
  const target = event.target as HTMLInputElement | HTMLTextAreaElement;
  const next = [...rows.value];
  const current = next[index]!;
  next[index] = { ...current, value: { ...current.value, [field]: target.value } };
  commit(next);
}
</script>

<template>
  <fieldset class="presets-editor collection-editor">
    <legend><span class="heading-actions"><strong>{{ t('presetLegend') }}</strong>
      <CollectionAddButton v-if="rows" ref="addButton" :context="t('presetLegend')" :label="t('studioAddItem')" @click="add" />
    </span></legend>
    <p class="note">{{ t('presetNote') }}</p>
    <div v-if="rows === null">
      <p role="alert" class="error-text">{{ t('presetParseError') }}</p>
    </div>
    <template v-else>
      <ol ref="list" class="preset-list">
        <li v-for="(preset, index) in rows" :key="preset.key" class="preset-item">
          <div class="heading-actions">
            <button class="entry-toggle" type="button" :aria-expanded="!collapsed.has(preset.key)"
              :aria-controls="groupId + '-' + preset.key"
              @click="collapsed.has(preset.key) ? collapsed.delete(preset.key) : collapsed.add(preset.key)">
              <i aria-hidden="true" class="bi" :class="collapsed.has(preset.key) ? 'bi-chevron-right' : 'bi-chevron-down'" />
              {{ preset.value.title || t('presetName') + ' ' + (index + 1) }}
            </button>
            <div class="preset-actions">
              <AdjacentOrderButtons :index="index" :count="rows.length" :target-label="rowLabel(preset,index)" @move="move(index, $event)" />
              <CollectionDeleteButton :label="t('presetDelete')" :target="rowLabel(preset,index)" @remove="remove(index)" />
            </div>
          </div>
          <div v-show="!collapsed.has(preset.key)" :id="groupId + '-' + preset.key" class="collection-content">
            <label>{{ t('presetName') }}
              <input :value="preset.value.title" :aria-invalid="!preset.value.title.trim() || undefined" required
                @invalid="collapsed.delete(preset.key)" @input="edit(index, 'title', $event)" />
            </label>
            <span v-if="!preset.value.title.trim()" class="error-text">{{ t('presetTitleRequired') }}</span>
            <label>{{ t('presetBody') }}
              <textarea :value="preset.value.body" rows="3" @input="edit(index, 'body', $event)" />
            </label>
          </div>
        </li>
      </ol>
      <CollectionAddButton v-if="rows.length" append :label="t('presetAppend')" :context="t('presetLegend')" @click="add" />
    </template>
  </fieldset>
</template>

<style scoped>
.preset-list { padding:0;list-style:none; }
.preset-item { border-top:1px solid var(--color-border-base);padding:.5rem 0; }
.preset-actions { display:flex;align-items:center;gap:var(--space-action-gap); }
.entry-toggle { display:flex;align-items:center;gap:var(--space-action-gap);flex:1;min-width:0;min-height:var(--size-action-min);padding:0;text-align:start;font-weight:700;
  border:0;background:transparent;color:inherit;cursor:pointer;overflow-wrap:anywhere; }
label { display:block;margin-block:var(--space-field-group-gap); }
</style>
