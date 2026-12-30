<script setup lang="ts">
const route = useRoute();
const { t } = useUiLocale();
const seriesId = computed(() => String(route.params.id));
const { items, root, seriesName, authenticated, status, refresh } = useAdminSeriesNavigation(seriesId, () => t('stories'));
</script>
<template>
  <PageFrame :items="items">
    <PageTitle :title="t('stories')" />
    <p v-if="status === 'pending' || status === 'idle'" role="status">{{ t('loading') }}</p>
    <p v-else-if="status === 'error'" role="alert" class="error-text">
      {{ t('studioLibraryLoadError') }} <button type="button" class="inline-action action-primary" @click="refresh()">{{ t('retry') }}</button>
    </p>
    <p v-else-if="!authenticated" role="alert">{{ t('studioLoginRequired') }}</p>
    <p v-else-if="seriesName === null" role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p>
    <nav v-else class="reader-list" :aria-label="t('stories')">
      <NuxtLink :to="root+'/stories/volumes'">{{ t('studioKindVolume') }}</NuxtLink>
      <NuxtLink :to="root+'/stories/parts'">{{ t('studioKindPart') }}</NuxtLink>
      <NuxtLink :to="root+'/stories/chapters'">{{ t('chapter') }}</NuxtLink>
    </nav>
  </PageFrame>
</template>
