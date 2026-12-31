<script setup lang="ts">
import { useId } from 'vue';
import { parseRelativeYear } from '@eternalia/contracts';
const props=defineProps<{kind:'periodization'|'event';modelValue?:string;fieldId?:string;baseTitle?:string;fixedBase?:boolean}>();
const emit=defineEmits<{(e:'update:modelValue',value:string):void}>();
const {t}=useUiLocale();
const yearField=ref<HTMLInputElement|null>(null);
const yearErrorId=useId();
const validationRequested=ref(false);
defineExpose({focus:()=>{validationRequested.value=true;yearField.value?.focus();}});
const value=computed(()=>props.fixedBase?'0':props.modelValue??'');
const requiredMissing=computed(()=>props.kind==='periodization'&&!props.fixedBase&&!value.value.trim());
const invalid=computed(()=>requiredMissing.value?validationRequested.value:!!value.value.trim()&&parseRelativeYear(value.value)===null);
const yearId=useId();
</script>

<template>
  <section class="timeline-year-editor">
    <label>{{ t(kind==='periodization'?'studioPeriodRelativeYears':'readerTimelineLocalYear') }}
      <input :id="fieldId??yearId" ref="yearField" type="text" size="20" :value="value" :readonly="fixedBase" :aria-required="kind==='periodization'&&!fixedBase?'true':undefined" :aria-invalid="invalid?'true':undefined" :aria-describedby="invalid?yearErrorId:undefined"
        @input="emit('update:modelValue',($event.target as HTMLInputElement).value)" />
    </label>
    <p class="note">{{ t(kind==='periodization'?'studioTimelineOffsetHint':'studioTimelineLocalYearHint') }}</p>
    <p v-if="invalid" :id="yearErrorId" class="error-text" role="alert">{{ requiredMissing?t('studioRequiredField').replace('{field}',t('studioPeriodRelativeYears')):t('studioInvalidTimelineYear') }}</p>
    <TimelineYearOutput v-if="kind==='periodization'" kind="periodization" :year-id="fieldId??yearId"
      :year="value" :base-title="baseTitle" :invalid="invalid" />
  </section>
</template>
<style scoped>
.timeline-year-editor {display:grid;gap:.35rem;min-inline-size:0;}
.timeline-year-editor input {max-inline-size:24ch;}
.timeline-year-editor p {margin:0;}
</style>
