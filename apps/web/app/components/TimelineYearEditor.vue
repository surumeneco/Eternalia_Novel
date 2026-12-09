<script setup lang="ts">
import { useId } from 'vue';
import { commonTimelineYear, parseRelativeYear } from '@eternalia/contracts';
const props=defineProps<{kind:'periodization'|'event';modelValue?:string;periodTitle?:string;offset?:string}>();
const emit=defineEmits<{(e:'update:modelValue',value:string):void}>();
const {t}=useUiLocale();
const yearField=ref<HTMLInputElement|null>(null);
const yearErrorId=useId();
defineExpose({focus:()=>yearField.value?.focus()});
const invalid=computed(()=>!!props.modelValue?.trim()&&parseRelativeYear(props.modelValue)===null);
const common=computed(()=>props.kind==='periodization'
  ? parseRelativeYear(props.modelValue):commonTimelineYear(props.offset,props.modelValue));
</script>

<template>
  <section class="timeline-year-editor">
    <dl v-if="kind==='event'" class="year-information">
      <div><dt>{{ t('readerKindPeriodization') }}</dt><dd>{{ periodTitle ?? t('readerRefYearUnavailable') }}</dd></div>
    </dl>
    <label>{{ t(kind==='periodization'?'studioPeriodRelativeYears':'readerTimelineLocalYear') }}
      <input ref="yearField" type="text" size="20" maxlength="10000" :value="modelValue ?? ''" :aria-invalid="invalid?'true':undefined" :aria-describedby="invalid?yearErrorId:undefined"
        @input="emit('update:modelValue',($event.target as HTMLInputElement).value)" />
    </label>
    <p class="note">{{ t(kind==='periodization'?'studioTimelineOffsetHint':'studioTimelineLocalYearHint') }}</p>
    <p v-if="invalid" :id="yearErrorId" class="error-text" role="alert">{{ t('studioInvalidTimelineYear') }}</p>
    <dl class="year-information">
      <div><dt>{{ t(kind==='periodization'?'readerPeriodZeroCommonYear':'readerCommonYear') }}</dt>
        <dd><output>{{ common ?? t('readerRefYearUnavailable') }}</output></dd></div>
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
