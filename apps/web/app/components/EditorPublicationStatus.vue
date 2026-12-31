<script setup lang="ts">
import type { usePublicationLabels } from '~/composables/usePublicationLabels';
defineProps<{status:ReturnType<ReturnType<typeof usePublicationLabels>['publication']>}>();
const {t}=useUiLocale();
</script>

<template>
  <span class="publication-effective-status">
    <PublicationStatus role="group" :value="status.ownState" :aria-label="t('pubVisibilityLabel')+' '+status.own">{{ status.own }}</PublicationStatus>
    <PublicationStatus role="group" :value="status.readState" :aria-label="status.name">{{ status.value }}</PublicationStatus>
    <span v-if="status.reason">{{ status.reason }}</span>
    <span v-if="status.timing" class="scheduled-edition"><i class="bi bi-calendar3" aria-hidden="true" />{{ status.timing }}</span>
  </span>
</template>

<style scoped>
.publication-effective-status { display:flex; flex-wrap:wrap; align-items:center; gap:.25rem .65rem; overflow-wrap:anywhere; min-width:0; }
.scheduled-edition i { margin-inline-end:var(--space-action-gap); }
</style>
