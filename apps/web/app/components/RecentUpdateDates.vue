<script setup lang="ts">
import { formatJstDisplay } from '~/utils/jst-publication-time';
const props = defineProps<{ publicSince: number; publishedAt: number }>();
const { t, language } = useUiLocale();
</script>
<template>
  <span class="recent-dates">
    <span class="recent-public-start">{{ t('pubDateLabel') }} <time :datetime="new Date(props.publicSince).toISOString()">{{ formatJstDisplay(props.publicSince, language) }}</time></span>
    <span class="recent-public-update">{{ t('readerPublishedUpdated') }}<time :datetime="new Date(props.publishedAt).toISOString()">{{ formatJstDisplay(props.publishedAt, language) }}</time></span>
  </span>
</template>
<style scoped>
.recent-dates { display:grid; gap:.2rem; overflow-wrap:anywhere; }
</style>
