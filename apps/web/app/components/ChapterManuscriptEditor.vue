<script setup lang="ts">
import { MAX_CHAPTER_LENGTH, MAX_CHAPTER_PAGES, PAGE_MARKER, joinChapterPages } from '@eternalia/contracts';
import { insertManuscriptMarkup } from '~/utils/manuscript-markup';
const { t } = useUiLocale();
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
const chapterBodyLength = computed(() => joinChapterPages(chapterPages.value).length);
function jumpPage(index: number) {
  if (props.busy || composingBody.value || index < 0 || index >= chapterPages.value.length) return;
  selectedPage.value = index;
  nextTick(() => bodyTextarea.value?.focus());
}
function insertPage(position: 'after' | 'end' | 'cursor') {
  if (props.busy || composingBody.value) return;
  if (chapterPages.value.length >= MAX_CHAPTER_PAGES) {
    emit('error', t('studioPageLimit'));
    return;
  }
  if (chapterBodyLength.value + PAGE_MARKER.length > MAX_CHAPTER_LENGTH) {
    emit('error', t('studioBodyTooLong'));
    return;
  }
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
  if (chapterBodyLength.value - selectedPageBody.value.length + result.value.length > MAX_CHAPTER_LENGTH) {
    emit('error', t('studioBodyTooLong'));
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
    <button type="button" class="inline-action" :disabled="busy || composingBody" @mousedown.prevent @click="insertRuby()">{{ t('studioRubyButton') }}</button>
    <nav class="page-controls" :aria-label="t('studioPageControls')">
      <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === 0" @click="jumpPage(selectedPage - 1)">{{ t('studioPagePrevious') }}</button>
      <label>{{ t('studioPageSelect') }}
        <select :value="selectedPage" :disabled="busy || composingBody" @change="jumpPage(Number(($event.target as HTMLSelectElement).value))">
          <option v-for="(_, index) in chapterPages" :key="index" :value="index">{{ index + 1 }} / {{ chapterPages.length }}</option>
        </select>
      </label>
      <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === chapterPages.length - 1" @click="jumpPage(selectedPage + 1)">{{ t('studioPageNext') }}</button>
      <button type="button" class="inline-action" :disabled="busy || composingBody" @click="insertPage('after')">{{ t('studioPageButton') }}</button>
      <button v-if="selectedPage < chapterPages.length - 1" type="button" class="inline-action" :disabled="busy || composingBody" @click="insertPage('end')">{{ t('studioPageAppend') }}</button>
      <button type="button" class="inline-action" :disabled="busy || composingBody" @mousedown.prevent @click="insertPage('cursor')">{{ t('studioPageSplit') }}</button>
      <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === 0" @click="reorderPage(-1)">{{ t('studioPageMoveUp') }}</button>
      <button type="button" class="inline-action" :disabled="busy || composingBody || selectedPage === chapterPages.length - 1" @click="reorderPage(1)">{{ t('studioPageMoveDown') }}</button>
    </nav>
  </div>
  <label>{{ t('studioBodyLabel') }}
    <textarea ref="bodyTextarea" class="manuscript-body" v-model="selectedPageBody" rows="14" maxlength="100000"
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
.manuscript-toolbar { display:flex;flex-wrap:wrap;gap:.4rem;margin:1rem 0 .4rem;align-items:center; }
.page-controls { display:flex;flex-wrap:wrap;gap:.35rem;align-items:end; }
.page-controls select { margin-top:.2rem;min-width:5rem;width:auto; }
</style>
