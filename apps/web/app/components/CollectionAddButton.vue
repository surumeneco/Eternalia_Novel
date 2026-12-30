<script setup lang="ts">
defineProps<{ label: string; context?: string; append?: boolean }>();
const control = ref<HTMLButtonElement | null>(null);
defineExpose({ focus: () => control.value?.focus() });
</script>

<template>
  <button ref="control" type="button" class="inline-action action-accent" :class="append ? 'action-append' : 'action-icon'"
    :aria-label="[context, label].filter(Boolean).join(' - ')" :title="label">
    <i class="bi bi-plus-square" aria-hidden="true" /><span class="visually-hidden">{{ label }}</span>
  </button>
</template>
