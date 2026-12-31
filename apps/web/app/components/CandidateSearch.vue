<script setup lang="ts">
import { useId } from 'vue';
type Choice = { id: string; title: string };
const props = defineProps<{
  label: string; choices: Choice[]; selectedId?: string; disabled?: boolean;
}>();
const emit = defineEmits<{ choose: [id: string]; clear: [] }>();
const { language } = useUiLocale();
const input = ref<HTMLInputElement | null>(null);
const listId = useId();
const expanded = ref(false);
const composing = ref(false);
const query = ref('');
const active = ref(-1);
const selected = computed(() => props.choices.find(c => c.id === props.selectedId));
const matches = computed(() => {
  const term = query.value.trim().normalize('NFC').toLocaleLowerCase();
  return props.choices.filter(c => c.title.normalize('NFC').toLocaleLowerCase().includes(term));
});
const current = computed(() => matches.value[active.value]);
function dismiss() {
  composing.value = false;
  query.value = '';
  expanded.value = false;
  active.value = -1;
}
watch([() => props.disabled, () => props.selectedId], dismiss);
watch(matches, () => { active.value = -1; }, { flush: 'sync' });
function onInput(event: Event) {
  query.value = (event.target as HTMLInputElement).value;
  expanded.value = true;
}
function choose(choice: Choice) {
  if (composing.value || props.disabled || !matches.value.some(c => c.id === choice.id)) return;
  input.value?.focus({ preventScroll: true });
  emit('choose', choice.id);
  dismiss();
}
async function keydown(event: KeyboardEvent) {
  if (composing.value || event.isComposing || event.keyCode === 229) {
    if (event.key === 'Escape') event.stopPropagation();
    return;
  }
  if (event.key === 'Escape' && expanded.value) {
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    if (expanded.value && current.value) choose(current.value);
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    expanded.value = true;
    const count = matches.value.length;
    if (!count) return;
    const up = event.key === 'ArrowUp';
    active.value = active.value < 0 ? (up ? count - 1 : 0) : (active.value + (up ? -1 : 1) + count) % count;
    await nextTick();
    document.getElementById(listId + '-' + active.value)?.scrollIntoView({ block: 'nearest' });
  }
}
</script>

<template>
  <div class="candidate-search">
    <label :for="listId + '-input'">{{ label }}</label>
    <div class="candidate-field">
      <!-- Leave composing keydown to the IME. Chromium can still emit a keypress
           that would submit the surrounding form instead of confirming text. -->
      <input ref="input" :id="listId + '-input'" type="search" autocomplete="off" role="combobox"
        :aria-label="label" :aria-expanded="expanded" :aria-controls="listId" aria-autocomplete="list"
        :aria-activedescendant="expanded && current ? listId + '-' + active : undefined"
        :disabled="disabled" :data-selected-id="selectedId || undefined" :value="expanded ? query : selected?.title ?? ''"
        @focus="input?.select()" @click="expanded = true" @input="onInput" @blur="dismiss"
        @compositionstart="composing = true" @compositionend="composing = false" @keydown="keydown" @keypress.enter.prevent />
      <ActionButton v-if="selectedId" icon :disabled="disabled"
        :aria-label="label + (language === 'en' ? ' - Clear' : 'を解除')" @click="emit('clear'); dismiss(); input?.focus()">
        <i class="bi bi-x-lg" aria-hidden="true" />
      </ActionButton>
    </div>
    <ul v-show="expanded" :id="listId" role="listbox" :aria-label="label + (language === 'en' ? ' - Choices' : 'の候補')">
      <li v-for="(choice, index) in expanded ? matches : []" :key="choice.id"
        role="option" :data-candidate-id="choice.id" :id="listId + '-' + index" :aria-selected="active === index"
        @mousedown.prevent @click="choose(choice)">{{ choice.title }}</li>
    </ul>
    <p v-if="expanded && !matches.length" class="note" role="status">{{ language === 'en' ? 'No matches' : '候補がありません' }}</p>
  </div>
</template>

<style scoped>
.candidate-search { min-width:0; }
.candidate-field { display:flex; align-items:center; gap:var(--space-action-gap); }
.candidate-field input { flex:1; width:100%; min-width:0; }
ul { padding:0; margin:0; list-style:none; max-height:14rem; overflow:auto; overscroll-behavior:contain; }
li { min-height:var(--size-action-min); padding:.6rem .4rem; overflow-wrap:anywhere; border-bottom:1px solid var(--color-border-base); cursor:pointer; }
li:is([aria-selected=true], :hover) { background:var(--color-background-soft); box-shadow:inset 3px 0 var(--color-concept-main); }
</style>
