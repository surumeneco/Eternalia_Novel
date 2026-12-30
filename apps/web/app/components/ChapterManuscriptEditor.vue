<script setup lang="ts">
import { insertManuscriptMarkup } from '~/utils/manuscript-markup';
const { t, language } = useUiLocale();
const props = defineProps<{busy: boolean}>();
const emit = defineEmits<{error: [message: string]; compositionEnd: []}>();
const chapterPages = defineModel<string[]>('pages', {required: true});
const selectedPage = defineModel<number>('page', {required: true});
const composingBody = defineModel<boolean>('composing', {required: true});
const bodyTextarea = ref<HTMLTextAreaElement | null>(null);
const selectedPageBody = computed<string>({
  get: () => chapterPages.value[selectedPage.value] ?? '',
  set: value => { const pages = chapterPages.value.slice(); pages[selectedPage.value] = value; chapterPages.value = pages; },
});
const pageTools = ref<HTMLElement | null>(null);
const opener = ref<HTMLButtonElement | null>(null);
const menuId = useId();
const expanded = ref(false);
const atEnd = computed(() => selectedPage.value === chapterPages.value.length - 1);
const menuLabel = computed(() => language.value === 'en' ? 'Add a page' : 'ページを追加');
function dismissOutside(event: Event) {
  if (!pageTools.value?.contains(event.target as Node)) expanded.value = false;
}
function escape(event: KeyboardEvent) {
  if (!expanded.value || event.isComposing) return;
  event.preventDefault();
  event.stopPropagation();
  expanded.value = false;
  opener.value?.focus({ preventScroll:true });
}
watch([selectedPage, composingBody, () => props.busy], () => { expanded.value = false; });
onMounted(() => {
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', dismissOutside);
  document.removeEventListener('focusin', dismissOutside);
});
function selection() {
  const el = bodyTextarea.value;
  return el && { start: el.selectionStart, end: el.selectionEnd, direction: el.selectionDirection, scroll: el.scrollTop };
}
function restoreSelection(saved: NonNullable<ReturnType<typeof selection>>) {
  const el = bodyTextarea.value;
  if (!el) return;
  el.focus({ preventScroll:true });
  el.setSelectionRange(saved.start,saved.end,saved.direction);
  el.scrollTop = saved.scroll;
  el.scrollIntoView({ block:'nearest', behavior:'instant' });
}
defineExpose({ selection, restoreSelection });
function jumpPage(index: number) {
  if (props.busy || composingBody.value || index < 0 || index >= chapterPages.value.length) return;
  selectedPage.value = index;
  nextTick(() => bodyTextarea.value?.focus());
}
function insertPage(position: 'after' | 'end' | 'cursor') {
  if (props.busy || composingBody.value || (position === 'end' && atEnd.value)) return;
  expanded.value = false;
  const pages = chapterPages.value.slice();
  const index = position === 'end' ? pages.length : selectedPage.value + 1;
  let next = '';
  if (position === 'cursor') {
    const current = selectedPageBody.value;
    // A textarea counts CRLF as a single LF. Keep the original page bytes when splitting.
    let at = bodyTextarea.value?.selectionStart;
    if (at !== undefined && current.includes('\r\n')) {
      for (let i = 0; i < at; i++) {
        if (current[i] === '\r' && current[i + 1] === '\n') at++;
      }
    }
    // Validate a UTF-16 boundary using the same ruby and grapheme rules as the writing toolbar.
    // Split the page array directly so a literal [[page]] in the prose survives.
    if (at === undefined || !insertManuscriptMarkup(current, at, at, 'page')) {
      emit('error', t('studioPageBoundary'));
      bodyTextarea.value?.focus();
      return;
    }
    pages[selectedPage.value] = current.slice(0, at);
    next = current.slice(at);
  }
  pages.splice(index, 0, next);
  chapterPages.value = pages;
  selectedPage.value = index;
  emit('error', '');
  nextTick(() => {
    bodyTextarea.value?.focus();
    bodyTextarea.value?.setSelectionRange(0, 0);
  });
}
function reorderPage(delta: number) {
  if (props.busy || composingBody.value) return;
  const current = selectedPage.value, next = current + delta;
  if (next < 0 || next >= chapterPages.value.length) return;
  // Move complete page values, never recreate them from substrings or a marker.
  const pages = chapterPages.value.slice();
  const [page] = pages.splice(current, 1);
  pages.splice(next, 0, page!);
  chapterPages.value = pages;
  selectedPage.value = next;
  nextTick(() => bodyTextarea.value?.focus());
}
function insertRuby() {
  const el = bodyTextarea.value;
  if (!el || composingBody.value || props.busy) return;
  const start = el.selectionStart;
  const end = el.selectionEnd;
  const body = el.value;
  const result = insertManuscriptMarkup(body, start, end, 'ruby');
  if (!result) {
    emit('error', t('studioRubyInvalid'));
    return;
  }
  // A direct v-model assignment (and setRangeText) bypasses the browser's
  // native Undo history. insertText preserves a single undoable edit in
  // Chromium; retain a value fallback for browsers where it is unavailable.
  const replaceEnd = end;
  const insertedText = result.value.slice(start, result.value.length - (body.length - replaceEnd));
  el.focus();
  el.setSelectionRange(start, replaceEnd);
  let nativeInserted = false;
  try {
    nativeInserted = document.execCommand('insertText', false, insertedText);
  } catch { /* Unsupported editing command; use the model fallback below. */ }
  selectedPageBody.value = nativeInserted && el.value === result.value ? el.value : result.value;
  emit('error', '');
  nextTick(() => {
    const current = bodyTextarea.value;
    if (!current) return;
    current.focus();
    current.setSelectionRange(result.selectionStart, result.selectionEnd);
  });
}
</script>

<template>
  <div class="manuscript-toolbar" role="group" :aria-label="t('studioManuscriptToolbar')">
    <nav class="page-controls" :aria-label="t('studioPageControls')">
      <button type="button" class="inline-action action-icon" :disabled="busy || composingBody || selectedPage === 0"
        :aria-label="t('studioPagePrevious')" :title="t('studioPagePrevious')" @click="jumpPage(selectedPage - 1)">
        <i class="bi bi-chevron-left" aria-hidden="true" />
      </button>
      <label><span class="visually-hidden">{{ t('studioPageSelect') }}</span>
        <select :value="selectedPage" :disabled="busy || composingBody" @change="jumpPage(Number(($event.target as HTMLSelectElement).value))">
          <option v-for="(_, index) in chapterPages" :key="index" :value="index">{{ index + 1 }} / {{ chapterPages.length }}</option>
        </select>
      </label>
      <button type="button" class="inline-action action-icon" :disabled="busy || composingBody || atEnd"
        :aria-label="t('studioPageNext')" :title="t('studioPageNext')" @click="jumpPage(selectedPage + 1)">
        <i class="bi bi-chevron-right" aria-hidden="true" />
      </button>
    </nav>
    <div class="manuscript-actions">
      <button type="button" class="inline-action" :disabled="busy || composingBody" :aria-label="t('studioRubyButton')"
        :title="t('studioRubyButton')" @mousedown.prevent @click="insertRuby()">{{ language === 'en' ? 'Ruby' : 'ルビ' }}</button>
      <button type="button" class="inline-action action-icon" :disabled="busy || composingBody || selectedPage === 0"
        :aria-label="t('studioPageMoveUp')" :title="t('studioPageMoveUp')" @click="reorderPage(-1)">
        <i class="bi bi-arrow-up" aria-hidden="true" />
      </button>
      <button type="button" class="inline-action action-icon" :disabled="busy || composingBody || atEnd"
        :aria-label="t('studioPageMoveDown')" :title="t('studioPageMoveDown')" @click="reorderPage(1)">
        <i class="bi bi-arrow-down" aria-hidden="true" />
      </button>
      <div ref="pageTools" class="page-tools" @keydown.esc="escape">
        <button ref="opener" type="button" class="inline-action action-icon action-accent" :disabled="busy || composingBody"
          :aria-label="menuLabel" :title="menuLabel" :aria-expanded="expanded" :aria-controls="menuId" @click="expanded = !expanded">
          <i class="bi bi-plus-square" aria-hidden="true" />
        </button>
        <div v-show="expanded" :id="menuId" class="page-insert" role="group" :aria-label="menuLabel">
          <button type="button" class="inline-action" :disabled="busy || composingBody" @click="insertPage('after')">{{ t('studioPageButton') }}</button>
          <button type="button" class="inline-action" :disabled="busy || composingBody || atEnd" @click="insertPage('end')">{{ t('studioPageAppend') }}</button>
          <button type="button" class="inline-action" :disabled="busy || composingBody" @mousedown.prevent @click="insertPage('cursor')">{{ t('studioPageSplit') }}</button>
        </div>
      </div>
    </div>
  </div>
  <label>{{ t('studioBodyLabel') }}
    <textarea ref="bodyTextarea" class="manuscript-body" v-model="selectedPageBody" data-field="body" rows="14"
      @compositionstart="composingBody = true" @compositionend="composingBody = false; emit('compositionEnd')"
      :placeholder="t('studioMarkupPlaceholder')"></textarea>
  </label>
</template>

<style scoped>
label { display:block;margin-block:var(--space-field-group-gap);font-weight:650; }
textarea { resize:vertical; }
/* Author manuscript only: a readable horizontal writing measure with ample room
 * for Japanese prose. Keep the inherited stone palette and leave the other
 * structured editors' input geometry unchanged. These are trial UX values. */
textarea.manuscript-body {
  width: 100%;
  max-width: 72ch;
  min-height: clamp(24rem, 58vh, 46rem);
  line-height: 1.95;
  font-weight: 400; /* override bold label weight for the editable prose itself */
  padding: clamp(.8rem, 1.4vw, 1.1rem);
  overflow-wrap: anywhere;
}
.manuscript-toolbar,.page-controls,.manuscript-actions { display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;min-width:0; }
.manuscript-toolbar { margin:.5rem 0;justify-content:space-between; }
.manuscript-actions { position:relative;margin-inline-start:auto; }
.manuscript-actions > button:first-child { padding-inline:.45rem; }
.page-controls label,.page-controls select { margin:0; }
.page-controls select { width:auto;min-width:5rem;max-width:100%;font-variant-numeric:tabular-nums; }
.page-insert { position:absolute;right:0;top:100%;z-index:4;display:grid;gap:.3rem;padding:.4rem;
  width:min(16rem,74vw);background:var(--color-background-base);border:1px solid var(--color-border-base);border-radius:var(--radius-panel);box-shadow:var(--shadow-panel); }
.page-insert button { white-space:normal;overflow-wrap:anywhere; }
</style>
