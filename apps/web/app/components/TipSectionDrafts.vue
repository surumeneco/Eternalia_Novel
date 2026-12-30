<script setup lang="ts">
import type { AdminEditorNode, AdminEditorTarget } from '@eternalia/contracts';
import { adminCreatePath, adminEditPath, adminGridPath } from '~/utils/admin-node-route';
import { localizeMutationError } from '~/utils/api-error-localization';

const props = defineProps<{
  seriesId:string; tipId:string; sections:AdminEditorNode[];
  disabled:boolean; statusFor:(section:AdminEditorNode)=>string;
}>();
const emit = defineEmits<{saved:[section:AdminEditorNode]}>();
const { t, language } = useUiLocale();
const { confirm } = useAppDialog();
const field=ref<HTMLInputElement>();
const opener=ref<HTMLButtonElement>();
const opened=ref(false);
const source=ref<AdminEditorTarget|null>(null);
const title=ref(''),body=ref('');
const working=ref(false),unconfirmed=ref(false),saved=ref(false);
const error=ref('');
const titleErrorId=useId();
const validateTitle=ref(false);
const titleError=computed(()=>validateTitle.value && !title.value.trim()
  ? t('studioRequiredField').replace('{field}',t('presetName')) : '');
const dirty=computed(()=>opened.value && (title.value!==(source.value?.draft.title??'') ||
  body.value!==(source.value?.draft.body??'') || unconfirmed.value));
const locked=computed(()=>props.disabled || working.value);
const changedElsewhere=computed(()=>!!source.value &&
  props.sections.find(s=>s.id===source.value?.id)?.revision!==source.value.revision);
function preventSubmit(event:KeyboardEvent) {
  if (!event.isComposing) event.preventDefault();
}
const confirmRecovery=useRecoveryConfirmation();
const recovery=useAuthorRecovery(()=>dirty.value?{base:source.value?.revision,id:source.value?.id??null,title:title.value,body:body.value}:null,async draft=>{
  working.value=true;
  try {
    const section=draft.id ? await readSection(draft.id) : null;
    if(section && !await confirmRecovery(draft.base,section.revision))return false;
    accept(section);title.value=draft.title;body.value=draft.body;
  } finally { working.value=false; }
});
onMounted(()=>recovery.start('sections:'+props.seriesId+':'+props.tipId));
function reset() {
  recovery.clearCurrent();
  opened.value=false;
  source.value=null;
  title.value=''; body.value=''; validateTitle.value=false;
  error.value=''; saved.value=false; unconfirmed.value=false;
}
defineExpose({dirty,working,reset,discardBackup:recovery.clearCurrent});

async function readSection(id:string):Promise<AdminEditorTarget> {
  const rows=await $fetch<AdminEditorNode[]>('/api/admin/editor-context',
    {query:{mode:'edit',seriesId:props.seriesId,kind:'tipSection',id}});
  const section=rows.find(row=>row.id===id && row.kind==='tipSection' && row.parentId===props.tipId);
  if(!section || typeof section.draft.body!=='string') throw new Error('Missing setting section');
  return section as AdminEditorTarget;
}
function accept(section:AdminEditorTarget|null) {
  source.value=section;
  title.value=section?.draft.title??'';
  body.value=section?.draft.body??'';
  opened.value=true;
}
async function open(event:MouseEvent,id?:string) {
  const trigger=event.currentTarget as HTMLButtonElement;
  if(locked.value || (dirty.value && !await confirm(t('sectionDiscard'), undefined, 'discard')))return;
  working.value=true;
  try {
    const section=id ? await readSection(id) : null;
    reset();
    accept(section);
    if(section)report(section);
    opener.value=trigger;
  } catch {
    error.value=t('studioLibraryLoadError');
  } finally {
    working.value=false;
    await nextTick();
    field.value?.focus();
  }
}
async function close() {
  if(locked.value || (dirty.value && !await confirm(t('sectionDiscard'), undefined, 'discard')))return;
  reset();
  await nextTick();
  opener.value?.focus();
}
function report(section:AdminEditorTarget) {
  // Only the edited section's summary can change in the parent's context.
  emit('saved',{...section,draft:{title:section.draft.title,details:{}}});
}
async function save() {
  if(locked.value || !dirty.value || unconfirmed.value || changedElsewhere.value)return;
  const original=source.value;
  const content={title:title.value.trim(),body:body.value,details:{...original?.draft.details}};
  validateTitle.value=true;
  if(!content.title){error.value='';field.value?.focus();return;}
  working.value=true; saved.value=false; error.value='';
  try {
    let id:string;
    try {
      if(original) {
        id=original.id;
        await $fetch('/api/admin/nodes/'+encodeURIComponent(id),{method:'PATCH',
          body:{expectedRevision:original.revision,content}});
      } else {
        const result=await $fetch<{id:string}>('/api/admin/nodes',{method:'POST',
          body:{kind:'tipSection',parentId:props.tipId,content}});
        id=result.id;
      }
    } catch(cause) {
      const message=localizeMutationError(cause,language.value,t,t('studioSaveError'),t('apiMutationResultUnknown'));
      unconfirmed.value=message===t('apiMutationResultUnknown');
      error.value=message;
      return;
    }
    const section=await readSection(id);
    if(section.revision!==(original?.revision??0)+1 || section.draft.title!==content.title ||
        section.draft.body!==content.body || (!original && (section.published||section.isPublic))) {
      unconfirmed.value=true;
      error.value=t('apiMutationResultUnknown');
      return;
    }
    accept(section);
    report(section);
    saved.value=true;
  } catch {
    unconfirmed.value=true;
    error.value=t('studioPostUpdateRefreshError');
  } finally { working.value=false; }
}
</script>

<template>
  <section class="tip-section-list">
    <h3>{{ t('tipSections') }}</h3>
    <p class="note">{{ t('sectionHelp') }}</p>
    <p v-if="!sections.length" class="note">{{ t('studioEmpty') }}</p>
    <ol v-else>
      <li v-for="section in sections" :key="section.id">
        <NuxtLink :to="adminEditPath(seriesId,'tipSection',section.id)">{{ section.draft.title }}</NuxtLink>
        <span class="note">{{ statusFor(section) }}</span>
        <button type="button" class="inline-action" :disabled="locked" :aria-label="t('sectionEditHere')+' — '+section.draft.title"
          @click="open($event,section.id)">{{ t('sectionEditHere') }}</button>
      </li>
    </ol>
    <div class="section-actions">
      <button type="button" class="inline-action" :disabled="locked" @click="open($event)">{{ t('sectionAddHere') }}</button>
      <NuxtLink :to="adminCreatePath(seriesId,'tipSection',tipId)">{{ t('tipSectionAdd') }}</NuxtLink>
      <NuxtLink :to="{path:adminGridPath(seriesId,'tipSection'),query:{tip:tipId}}">
        {{ t('gridManageParent').replace('{target}',language==='en'?t('tipSections'):t('tipSection')) }}
      </NuxtLink>
    </div>
    <AuthorRecoveryNotice :recovery="recovery" :disabled="locked" />
    <p v-if="!opened && error" class="error-text" role="alert">{{ error }}</p>
    <fieldset v-if="opened" class="section-draft" :disabled="working">
      <legend>{{ source?.draft.title ?? t('tipSectionAdd') }}</legend>
      <label>{{ t('presetName') }}
        <input ref="field" v-model="title" data-field="title" aria-required="true" @keydown.enter="preventSubmit"
          :aria-invalid="titleError?'true':undefined" :aria-describedby="titleError?titleErrorId:undefined"
          @input="saved=false" />
      </label>
      <p v-if="titleError" :id="titleErrorId" class="error-text" role="alert">{{ titleError }}</p>
      <label>{{ t('sectionBody') }}<textarea v-model="body" data-field="body" rows="7" @input="saved=false" /></label>
      <p v-if="error || changedElsewhere" class="error-text" role="alert">{{ error || t('apiErrorConflict') }}</p>
      <p v-else-if="saved" role="status">{{ t('sectionSaved') }}</p>
      <div class="section-actions">
        <button type="button" class="inline-action action-primary"
          :disabled="locked || !dirty || changedElsewhere || unconfirmed" @click="save">{{ t('sectionSave') }}</button>
        <button type="button" class="inline-action" :disabled="locked" @click="close">{{ t('sectionClose') }}</button>
      </div>
    </fieldset>
  </section>
</template>

<style scoped>
.tip-section-list { margin-block:1rem;min-width:0; }
ol { padding-inline-start:1.5rem; }
li { margin-block:.6rem;overflow-wrap:anywhere; }
li .note,li button { margin-inline-start:.5rem; }
.section-actions { display:flex;align-items:center;gap:.75rem;flex-wrap:wrap; }
.section-draft { min-width:0;margin:1rem 0;padding:.8rem;border:1px solid var(--color-border-base); }
legend { font-weight:650;max-width:100%;overflow-wrap:anywhere; }
label { display:block;margin-block:.75rem; }
</style>
