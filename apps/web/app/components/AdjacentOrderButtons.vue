<script setup lang="ts">
const { t } = useUiLocale();
const props = defineProps<{ index: number; count: number; targetLabel: string; disabled?: boolean }>();
const emit = defineEmits<{ move: [direction: -1 | 1] }>();
const up = ref<HTMLButtonElement | null>(null);
const down = ref<HTMLButtonElement | null>(null);

// A server-backed list disables both arrows while checking the sibling set.
// Keep this intent on the keyed row until that check finishes.
let waiting: -1 | 1 | null = null;
watch(() => props.disabled, (disabled) => {
  if (disabled || waiting === null) return;
  const direction = waiting;
  waiting = null;
  if (document.activeElement === document.body || document.activeElement === up.value || document.activeElement === down.value) {
    restoreFocus(direction);
  }
}, { flush: 'post' });

async function move(direction: -1 | 1, event: MouseEvent) {
  const destination = props.index + direction;
  if (props.disabled || destination < 0 || destination >= props.count) return;
  const retainFocus = document.activeElement === event.currentTarget;
  emit('move', direction);
  if (!retainFocus) return;
  await nextTick();
  if (props.disabled) {
    waiting = direction;
    return;
  }
  restoreFocus(direction);
}
function restoreFocus(direction: -1 | 1) {
  // A keyed row retains its controls when its position changes. If the
  // selected direction reaches a boundary, retain focus on the other control
  // of this same row, not on a different record or the document body.
  const preferred = direction === -1 ? up.value : down.value;
  const fallback = direction === -1 ? down.value : up.value;
  const target = preferred && !preferred.disabled ? preferred : fallback;
  if (target && !target.disabled) target.focus();
}
</script>

<template>
  <div class="adjacent-order-actions">
    <button ref="up" type="button" class="inline-action action-icon" :disabled="disabled || index <= 0"
      :aria-label="targetLabel + t('orderMoveUpSuffix')" :title="targetLabel + t('orderMoveUpSuffix')"
      @click="move(-1, $event)"><i class="bi bi-arrow-up" aria-hidden="true" /></button>
    <button ref="down" type="button" class="inline-action action-icon" :disabled="disabled || index >= count - 1"
      :aria-label="targetLabel + t('orderMoveDownSuffix')" :title="targetLabel + t('orderMoveDownSuffix')"
      @click="move(1, $event)"><i class="bi bi-arrow-down" aria-hidden="true" /></button>
  </div>
</template>

<style scoped>
.adjacent-order-actions { display:inline-flex;align-items:center;gap:var(--space-action-gap); }
</style>
