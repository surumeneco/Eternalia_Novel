<script setup lang="ts">
const route = useRoute();
const { t } = useUiLocale();
const seriesId = computed(() => String(route.params.id));
const { items, root, seriesName, authenticated, status, refresh } = useAdminSeriesNavigation(seriesId, () => t('tips'));
</script>
<template>
  <PageFrame :items="items">
    <PageTitle :title="t('tips')" />
    <p v-if="status === 'pending' || status === 'idle'" role="status">{{ t('loading') }}</p>
    <p v-else-if="status === 'error'" role="alert" class="error-text">
      {{ t('studioLibraryLoadError') }} <button type="button" class="inline-action" @click="refresh()">{{ t('retry') }}</button>
    </p>
    <p v-else-if="!authenticated" role="alert">{{ t('studioLoginRequired') }}</p>
    <p v-else-if="seriesName === null" role="alert" class="error-text">{{ t('apiErrorNotFound') }}</p>
    <nav v-else class="reader-list" :aria-label="t('tips')">
      <NuxtLink :to="root+'/settings/categories'">{{ t('studioKindCategory') }}</NuxtLink>
      <NuxtLink :to="root+'/settings/tips'">{{ t('tip') }}</NuxtLink>
      <NuxtLink :to="root+'/settings/sections'">{{ t('tipSection') }}</NuxtLink>
    </nav>
  </PageFrame>
</template>
