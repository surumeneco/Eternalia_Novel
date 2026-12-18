<script setup lang="ts">
const route=useRoute();
const {t}=useUiLocale();
const tipId=computed(()=>{
  const value=route.query.tip;
  // Only the unscoped URL may show sections from every setting.
  return value===undefined?undefined:typeof value==='string'?value:'';
});
</script>
<template>
  <div><AdminNodeGrid :series-id="String(route.params.id)" kind="tipSection" :tip-id="tipId" :title="t('tipSection')" /></div>
</template>
