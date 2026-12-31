<script setup lang="ts">
import type { UiMessageKey } from '~/composables/useUiLocale';
const { t } = useUiLocale();
const route = useRoute();
const { data: auth, error: authError } = await useFetch<{ authenticated:boolean;configured:boolean }>('/api/auth/me');
const failure = computed<UiMessageKey | null>(() => {
  if (auth.value?.configured === false) return 'loginFailureUnavailable';
  switch (route.query.failure) {
    case 'invalid': return 'loginFailureInvalid';
    case 'cancelled': return 'loginFailureCancelled';
    case 'denied': return 'loginFailureDenied';
    case 'provider': return 'loginFailureProvider';
    case 'unavailable': return 'loginFailureUnavailable';
    case 'failed': return 'loginFailureGeneric';
    default: return authError.value || route.query.failure !== undefined ? 'loginFailureGeneric' : null;
  }
});
</script>
<template>
  <div><TopicPath :items="[{label:t('home'),to:'/'},{label:t('loginTitle')}]" />
    <ReaderPanel><PageTitle :title="t('loginTitle')" />
      <p v-if="failure" role="alert">{{ t(failure) }}</p>
      <NuxtLink v-if="auth?.authenticated" to="/admin">{{ t('adminHome') }}</NuxtLink>
      <template v-else>
        <p>{{ t('loginPublicReading') }}</p>
        <template v-if="auth?.configured !== false">
          <p v-if="!failure">{{ t('studioLoginRequired') }}</p>
          <ActionButton href="/api/auth/discord" variant="solid">{{ t(failure ? 'loginRetry' : 'studioDiscordLogin') }}</ActionButton>
        </template>
      </template>
      <NuxtLink to="/">{{ t('home') }}</NuxtLink>
    </ReaderPanel>
  </div>
</template>
