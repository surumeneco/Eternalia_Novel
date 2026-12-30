<script setup lang="ts">
const props = defineProps<{ label: string; target: string }>();
const emit = defineEmits<{ remove: [] }>();
const { language } = useUiLocale();
const { confirm } = useAppDialog();
const button = ref<HTMLButtonElement | null>(null);
async function remove() {
  const target = props.target;
  if (!await confirm(language.value === 'en' ? 'Remove this entry?' : 'この項目を削除しますか？', [target], 'delete')) return;
  // A new snapshot can replace the collection while the dialog is open.
  if (button.value?.isConnected && props.target === target) emit('remove');
}
</script>

<template>
  <button ref="button" type="button" class="inline-action action-icon action-danger"
    :aria-label="target + ' - ' + label" :title="label" @click="remove">
    <i class="bi bi-trash3" aria-hidden="true" /><span class="visually-hidden">{{ label }}</span>
  </button>
</template>
