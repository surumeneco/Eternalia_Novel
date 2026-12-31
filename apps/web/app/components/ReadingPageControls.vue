<script setup lang="ts">
const props = defineProps<{ position: 'top' | 'bottom'; currentPage: number; pageCount: number }>();
const emit = defineEmits<{ move: [delta: -1 | 1] }>();
const { t } = useUiLocale();
const navigation = ref<HTMLElement | null>(null);
const previous = ref<InstanceType<typeof import('./ActionButton.vue').default> | null>(null);
const next = ref<InstanceType<typeof import('./ActionButton.vue').default> | null>(null);

// Move reading position to the start of the new page. Preserve the direction
// of repeated operations when possible; never place focus on a disabled button.
function reveal(delta: -1 | 1) {
  const preferred = delta < 0 ? previous.value : next.value;
  const alternative = delta < 0 ? next.value : previous.value;
  const target = preferred && !preferred.element?.matches(':disabled') ? preferred : alternative;
  navigation.value?.scrollIntoView({ block: 'start', behavior: 'instant' });
  if (target && !target.element?.matches(':disabled')) target.focus({ preventScroll: true });
  else navigation.value?.focus({ preventScroll: true });
}
defineExpose({ reveal });
</script>

<template>
  <nav ref="navigation" class="reading-pages" :data-position="props.position" tabindex="-1"
    :aria-label="t(props.position === 'top' ? 'readerPagesNavTop' : 'readerPagesNavBottom')">
    <ActionButton ref="previous" class="page-control page-control-previous"
      :disabled="props.currentPage === 0" @click="emit('move', -1)">
      <i class="bi bi-chevron-left" aria-hidden="true" /> <span>{{ t('readerPreviousPage') }}</span>
    </ActionButton>
    <span class="reading-page-position" :aria-live="props.position === 'top' ? 'polite' : 'off'">
      {{ props.currentPage + 1 }} / {{ props.pageCount }}
    </span>
    <ActionButton ref="next" class="page-control page-control-next"
      :disabled="props.currentPage === props.pageCount - 1" @click="emit('move', 1)">
      <span>{{ t('readerNextPage') }}</span> <i class="bi bi-chevron-right" aria-hidden="true" />
    </ActionButton>
  </nav>
</template>

<style scoped>
/* DADS button sizing: 44 CSS px minimum target, Medium 48px height.
 * Equal tracks keep both action surfaces stable at the first/last page.
 * https://design.digital.go.jp/dads/components/button/usage/ */
.reading-pages {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  grid-template-areas: 'previous position next';
  align-items: stretch;
  gap: .75rem;
  margin: 1rem 0;
  scroll-margin-top: .75rem;
}
.page-control {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .4rem;
  min-width: 0;
  min-height: 48px;
  padding: .5rem .75rem;
  overflow-wrap: anywhere;
  line-height: 1.4;
}
.page-control-previous { grid-area: previous; }
.page-control-next { grid-area: next; }
.reading-page-position { grid-area: position; align-self: center; text-align: center; }
.page-control:enabled:hover { background: var(--color-background-input); text-decoration: underline; }
.page-control:enabled:active { background: var(--color-background-bold); }
@media (max-width: 520px) {
  .reading-pages {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas: 'position position' 'previous next';
  }
}
</style>
