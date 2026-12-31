<script setup lang="ts">
const { t } = useUiLocale();
const { current, resolve } = useAppDialog();
const dialog = ref<HTMLDialogElement | null>(null);
watch(current, async request => {
  await nextTick();
  if (request && !dialog.value?.open) dialog.value?.showModal();
  else if (!request && dialog.value?.open) dialog.value?.close();
}, { immediate: true });
function cancel(event: Event) {
  event.preventDefault();
  resolve(false);
}
onBeforeUnmount(() => { if (current.value) resolve(false); });
</script>
<template>
  <dialog ref="dialog" class="eternalia-dialog" aria-labelledby="dialog-message" @cancel="cancel" @close="!dialog?.open && resolve(false)">
    <p id="dialog-message">{{ current?.message }}</p>
    <ul v-if="current?.details?.length" class="dialog-targets" tabindex="0">
      <li v-for="(detail,index) in current.details" :key="index">
        <template v-if="typeof detail==='string'">{{ detail }}</template>
        <template v-else>
          <span v-for="(part,i) in detail.path" :key="i">{{ part }}<i class="bi bi-chevron-right" aria-hidden="true" /><span class="visually-hidden"> › </span></span>{{ detail.text }}
        </template>
      </li>
    </ul>
    <div class="dialog-actions">
      <ActionButton @click="resolve(false)">{{ current?.actions?.cancel ?? t('dialogCancel') }}</ActionButton>
      <ActionButton variant="solid" class="dialog-confirm" :tone="current?.actions?.danger ? 'danger' : undefined" @click="resolve(true)">{{ current?.actions?.accept ?? t('dialogAccept') }}</ActionButton>
    </div>
  </dialog>
</template>
<style scoped>
.eternalia-dialog { width:min(32rem,calc(100vw - 2rem)); padding:1.5rem; border:1px solid var(--color-border-base);
  border-radius:var(--radius-panel); background:var(--color-background-base); color:var(--color-text-base); box-shadow:0 20px 60px var(--color-backdrop); }
.eternalia-dialog[open] { display:flex; flex-direction:column; max-height:calc(100dvh - 2rem); overflow:auto; }
.eternalia-dialog > p { flex:0 0 auto; margin:0; overflow-wrap:anywhere; }
.eternalia-dialog::backdrop { background:var(--color-backdrop); }
.dialog-targets { flex:1 1 auto; min-height:0; margin:1rem 0 0; max-height: min(45vh, 18rem); overflow:auto; padding: .75rem 1.75rem; border:1px solid var(--color-border-base); overflow-wrap:anywhere; }
.dialog-targets li { white-space:pre-wrap; }
.dialog-targets .bi-chevron-right { margin-inline:var(--space-action-gap); }
.dialog-targets li + li { margin-top:.5rem; }
.dialog-actions { flex:0 0 auto; display:flex; flex-wrap:wrap; justify-content:flex-end; gap:.8rem; margin-top:1.5rem; }
@media (max-height: 420px) {
  .eternalia-dialog { padding:1rem; }
  .dialog-targets { margin-top:.5rem; padding-block:.5rem; }
  .dialog-actions { margin-top:.75rem; gap:var(--space-action-gap); }
}
</style>
