<script setup lang="ts">
defineProps<{ label: string; context?: string; append?: boolean }>();
const control = ref<InstanceType<typeof import('./ActionButton.vue').default> | null>(null);
defineExpose({ focus: () => control.value?.focus() });
</script>

<template>
  <ActionButton ref="control" tone="accent" :icon="!append" :class="{'action-append':append}"
    :aria-label="[context, label].filter(Boolean).join(' - ')" :title="label">
    <i class="bi bi-plus-square" aria-hidden="true" /><span class="visually-hidden">{{ label }}</span>
  </ActionButton>
</template>
