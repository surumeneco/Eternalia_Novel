<script setup lang="ts">
import { useId } from 'vue';
import { timelineYearIn, parseRelativeYear } from '@eternalia/contracts';
const props=defineProps<{kind:'periodization'|'event';modelValue?:string;periodTitle?:string;offset?:string;baseTitle?:string;fixedBase?:boolean}>();
const emit=defineEmits<{(e:'update:modelValue',value:string):void}>();
const {t,language}=useUiLocale();
const yearField=ref<HTMLInputElement|null>(null);
const yearErrorId=useId();
const validationRequested=ref(false);
defineExpose({focus:()=>{validationRequested.value=true;yearField.value?.focus();}});
const value=computed(()=>props.fixedBase?'0':props.modelValue??'');
const requiredMissing=computed(()=>props.kind==='periodization'&&!props.fixedBase&&!value.value.trim());
const invalid=computed(()=>requiredMissing.value?validationRequested.value:!!value.value.trim()&&parseRelativeYear(value.value)===null);
const common=computed(()=>props.kind==='periodization'
  ? parseRelativeYear(value.value):timelineYearIn(props.offset,value.value));
const yearResult=computed(()=>{
  if(!value.value.trim()&&props.kind==='event') return language.value==='en'?'Unplaced':'未配置';
  if(invalid.value) return language.value==='en'?'Invalid year':'入力エラー';
  return common.value ?? t('readerRefYearUnavailable');
});
const yearId=useId();
</script>

<template>
  <section class="timeline-year-editor">
    <dl v-if="kind==='event'" class="year-information">
      <div><dt>{{ t('readerKindPeriodization') }}</dt><dd>{{ periodTitle ?? t('readerRefYearUnavailable') }}</dd></div>
    </dl>
    <label>{{ t(kind==='periodization'?'studioPeriodRelativeYears':'readerTimelineLocalYear') }}
      <input :id="yearId" ref="yearField" type="text" size="20" :value="value" :readonly="fixedBase" :aria-required="kind==='periodization'&&!fixedBase?'true':undefined" :aria-invalid="invalid?'true':undefined" :aria-describedby="invalid?yearErrorId:undefined"
        @input="emit('update:modelValue',($event.target as HTMLInputElement).value)" />
    </label>
    <p class="note">{{ t(kind==='periodization'?'studioTimelineOffsetHint':'studioTimelineLocalYearHint') }}</p>
    <p v-if="invalid" :id="yearErrorId" class="error-text" role="alert">{{ requiredMissing?t('studioRequiredField').replace('{field}',t('studioPeriodRelativeYears')):t('studioInvalidTimelineYear') }}</p>
    <dl class="year-information">
      <div><dt>{{ baseTitle ?? t('readerRefYearUnavailable') }} - {{ t('readerTimelineBaseYear') }}<template v-if="kind==='periodization'"> ({{ t('readerPeriodZeroLabel') }})</template></dt>
        <dd><output :for="yearId" :aria-label="t('readerTimelineBaseYear')">{{ yearResult }}</output></dd></div>
    </dl>
  </section>
</template>

<style scoped>
.timeline-year-editor {display:grid;gap:.35rem;min-inline-size:0;}
.timeline-year-editor input {max-inline-size:24ch;}
.timeline-year-editor p,.year-information,.year-information dd {margin:0;}
.year-information {display:grid;gap:.35rem;}
.year-information>div {display:flex;flex-wrap:wrap;gap:.35rem .75rem;}
.year-information dt {font-weight:600;}
</style>
