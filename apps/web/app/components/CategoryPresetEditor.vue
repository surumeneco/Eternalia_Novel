<script setup lang="ts">
import AdjacentOrderButtons from './AdjacentOrderButtons.vue';
const { t } = useUiLocale();
interface Preset { title: string; body: string }
interface EditablePreset { key: number; value: Preset }

const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const rows = shallowRef<EditablePreset[] | null>(null);
const list = ref<HTMLOListElement | null>(null);
const addButton = ref<HTMLButtonElement | null>(null);
let nextKey = 0;
const row = (value: Preset): EditablePreset => ({ key: nextKey++, value });
const encode = (items: EditablePreset[]) => JSON.stringify(items.map(item => item.value));
watch(() => props.modelValue, raw => {
  try {
    const parsed: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed) || parsed.length > 30 ||
      !parsed.every(item => item && typeof item === 'object' &&
        typeof item.title === 'string' && (item.body == null || typeof item.body === 'string'))) {
      rows.value = null;
      return;
    }
    // Parent echo of our own edit preserves UI-only identity. A genuinely
    // different external value starts a new edit snapshot.
    if (rows.value && encode(rows.value) === JSON.stringify(parsed)) return;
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
  if (!rows.value || rows.value.length >= 30) return;
  commit([...rows.value, row({ title: '', body: '' })]);
  await nextTick();
  list.value?.lastElementChild?.querySelector<HTMLInputElement>('input')?.focus();
}
async function remove(index: number, event: MouseEvent) {
  if (!rows.value || !rows.value[index]) return;
  const retainFocus = document.activeElement === event.currentTarget;
  const next = rows.value.filter((_, i) => i !== index);
  commit(next);
  if (!retainFocus) return;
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
  <fieldset class="presets-editor">
    <legend>{{ t('presetLegend') }}</legend>
    <p class="note">{{ t('presetNote') }}</p>
    <div v-if="rows === null">
      <p role="alert" class="error-text">{{ t('presetParseError') }}</p>
    </div>
    <template v-else>
      <button ref="addButton" type="button" class="inline-action" :disabled="rows.length >= 30" @click="add">{{ t('studioAddItem') }}</button>
      <p v-if="rows.length >= 30" class="note">{{ t('presetLimit') }}</p>
      <ol ref="list" class="preset-list">
        <li v-for="(preset, index) in rows" :key="preset.key" class="preset-item">
          <label>{{ t('presetName') }}
            <input :value="preset.value.title" :aria-invalid="!preset.value.title.trim() || undefined" required maxlength="150" @input="edit(index, 'title', $event)" />
          </label>
          <span v-if="!preset.value.title.trim()" class="error-text">{{ t('presetTitleRequired') }}</span>
          <label>{{ t('presetBody') }}
            <textarea :value="preset.value.body" rows="3" maxlength="10000" @input="edit(index, 'body', $event)" />
          </label>
          <div class="preset-actions">
            <AdjacentOrderButtons :index="index" :count="rows.length"
              :target-label="preset.value.title || (t('presetName') + ' ' + (index + 1))"
              @move="move(index, $event)" />
            <button type="button" class="inline-action" @click="remove(index, $event)">{{ t('presetDelete') }}</button>
          </div>
        </li>
      </ol>
      <div v-if="rows.length && rows.length < 30" class="preset-actions">
        <button type="button" class="inline-action" @click="add">{{ t('presetAppend') }}</button>
      </div>
    </template>
  </fieldset>
</template>

<style scoped>
.presets-editor { min-width:0;padding:.75rem;border:1px solid var(--color-border-base); }
.presets-editor legend { font-weight:700; }
.preset-list { padding:0;list-style:none; }
.preset-item { border-top:1px solid var(--color-border-base);padding:1rem 0; }
.preset-actions { display:flex;flex-wrap:wrap;gap:.5rem; }
label { display:block;margin-block:var(--space-field-group-gap); }
</style>
