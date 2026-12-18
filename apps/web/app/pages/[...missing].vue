<script setup lang="ts">
const { t } = useUiLocale();
usePublicDocumentStatus(true, null);
</script>

<template>
  <PageFrame :items="[{label:t('home'), to:'/'}, {label:t('readerPageNotFound')}]">
    <div role="alert">
      <PageTitle :title="t('readerPageNotFound')" />
      <NuxtLink to="/">{{ t('home') }}</NuxtLink>
    </div>
  </PageFrame>
</template>
