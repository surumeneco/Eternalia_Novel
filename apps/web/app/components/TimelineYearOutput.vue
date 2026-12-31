<script setup lang="ts">
import { timelineYearIn, parseRelativeYear } from '@eternalia/contracts';
const props=defineProps<{kind:'periodization'|'event';yearId:string;year?:string;offset?:string;baseTitle?:string;invalid?:boolean}>();
const {t,language}=useUiLocale();
const yearResult=computed(()=>{
  const year=props.year??'';
  if(!year.trim() && props.kind==='event')return language.value==='en'?'Unplaced':'未配置';
  if(props.invalid || (year.trim() && parseRelativeYear(year)===null))return language.value==='en'?'Invalid year':'入力エラー';
  const result=props.kind==='periodization'?parseRelativeYear(year):timelineYearIn(props.offset,year);
  return result??t('readerRefYearUnavailable');
});
</script>

<template>
  <dl class="year-information" :class="{'timeline-year-editor':kind==='event'}">
    <div><dt>{{ baseTitle ?? t('readerRefYearUnavailable') }} - {{ t('readerTimelineBaseYear') }}<template v-if="kind==='periodization'"> ({{ t('readerPeriodZeroLabel') }})</template></dt>
      <dd><output :for="yearId" :aria-label="t('readerTimelineBaseYear')">{{ yearResult }}</output></dd></div>
  </dl>
</template>

<style scoped>
.year-information,.year-information dd {margin:0;}
.year-information>div {display:flex;flex-wrap:wrap;gap:.35rem .75rem;}
.year-information dt {font-weight:600;}
</style>
