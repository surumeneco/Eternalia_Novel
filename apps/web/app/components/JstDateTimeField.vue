<script setup lang="ts">
import { parseJstLocalDateTime } from '~/utils/jst-publication-time';
defineOptions({inheritAttrs:false});
const props=defineProps<{modelValue?:string;disabled?:boolean;label?:string}>();
const emit=defineEmits<{'update:modelValue':[value:string]; invalid:[flag:boolean]}>();
const {language}=useUiLocale();
const input=ref<HTMLInputElement|null>(null),picker=ref<HTMLInputElement|null>(null);
const id=useId();
const raw=ref('');
function normalize(v:string) {
  const value=v.trim().replaceAll('/','-').replace(' ','T');
  // The storage form omits zero seconds. Keep partial input untouched while editing.
  return value.endsWith(':00') && value.length===19 && parseJstLocalDateTime(value)!==null
    ? value.slice(0,16) : value;
}
const format=(value:string)=>value.replace('T',' ')+(value.length===16?':00':'');
const invalid=computed(()=>!!raw.value&&parseJstLocalDateTime(normalize(raw.value))===null);
watch(()=>props.modelValue,value=>{
  if(normalize(raw.value)!==(value??''))raw.value=format(value??'');
},{immediate:true});
function update(value:string,partial=false) {
  raw.value=value;
  const normalized=normalize(value)||value;
  emit('update:modelValue',normalized);
  emit('invalid',partial||invalid.value||!!value&&!normalized);
}
function picked(e:Event){
  const el=e.target as HTMLInputElement;
  if(!el.validity.valid){emit('invalid',true);return;}
  update(el.value);
  raw.value=format(el.value);
}
function check(e:Event){if((e.target as HTMLInputElement).validity.badInput)emit('invalid',true);}
function calendar(){
  const el = picker.value;
  if (!el?.showPicker) return el?.focus();
  try {
    el.showPicker();
  } catch {
    el.focus();
  }
}
defineExpose({focus:()=>input.value?.focus()});
</script>
<template>
  <span class="jst-field">
    <input ref="input" type="text" v-bind="$attrs" :value="raw" :disabled="disabled" :aria-label="label"
      :aria-invalid="invalid||$attrs['aria-invalid']===true||$attrs['aria-invalid']==='true'||undefined" :aria-describedby="($attrs['aria-describedby'] as string) || id" autocomplete="off"
      placeholder="YYYY-MM-DD HH:mm:ss" @input="update(($event.target as HTMLInputElement).value)"
      @blur="!invalid && (raw=format(normalize(raw)))" />
    <span class="jst-calendar">
      <button type="button" class="inline-action action-icon" :disabled="disabled"
        :aria-label="(label??'')+(language==='en'?' Calendar':' カレンダー')" @click="calendar"><i class="bi bi-calendar3" aria-hidden="true" /></button>
      <input ref="picker" type="datetime-local" step="1" :disabled="disabled" :value="invalid?'':modelValue"
        :aria-label="language==='en'?'Date picker':'日付と時刻の選択'" tabindex="-1"
        @input="picked" @change="picked" @keyup="check" @blur="check" />
    </span>
    <small :id="id" class="visually-hidden">{{ language==='en'?'Japan time, 24 hours, year-month-day hours:minutes:seconds':'日本時間、24時間制、年月日 時分秒' }}</small>
  </span>
</template>
<style scoped>
.jst-field {display:flex;gap:.35rem;min-width:0;align-items:center;}
.jst-field input[type=text] {min-width:0;flex:1 1 13rem;font-variant-numeric:tabular-nums;}
.jst-calendar {position:relative;flex:none;}
.jst-calendar input[type=datetime-local] {position:absolute;right:0;bottom:0;width:100%;height:100%;min-width:0;min-height:0;padding:0;opacity:0;pointer-events:none;}
.jst-calendar input[type=datetime-local]:focus-visible {opacity:1;pointer-events:auto;width:min(15rem,68vw);z-index:1;}
</style>
