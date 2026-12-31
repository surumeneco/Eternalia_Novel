<script setup lang="ts">
import type { AdminEditorNode, AdminEditorTarget } from '@eternalia/contracts';
import { canSoftDeleteOwnState } from '@eternalia/contracts';
import { matchesPublication, planPublication, publicationSuccess, savedSchedule, type PublicationResult } from '~/utils/publication-update';
import type { publicationTone } from '~/utils/author-publication-status';
import { parseJstLocalDateTime, formatJstSeconds } from '~/utils/jst-publication-time';
import { adjacentMove } from '~/utils/grid-order';
import { isMutationOutcomeUnknown, localizeMutationError } from '~/utils/api-error-localization';

const props = defineProps<{
  seriesId:string; ownerId:string; ownerTitle:string; kind:'tipSection'|'grammar'; now:number|null; sections:AdminEditorNode[];
  disabled:boolean; statusFor:(section:AdminEditorNode)=>string;
  toneFor:(section:AdminEditorNode)=>ReturnType<typeof publicationTone>;
}>();
const emit = defineEmits<{saved:[section:AdminEditorNode]; refreshed:[children:AdminEditorNode[]]}>();
const { t, language } = useUiLocale();
const { confirm } = useAppDialog();
const field=ref<HTMLInputElement|null>(null);
const grammar=computed(()=>props.kind==='grammar');
const childKind=computed(()=>t(grammar.value?'readerKindGrammar':'tipSection'));
function childTarget(node:AdminEditorNode,when=''){
  return {path:[props.ownerTitle],text:childKind.value+' '+node.draft.title+(when?' - '+formatJstSeconds(when)+' JST':'')};
}
const label=(ja:string,en:string)=>language.value==='en'?en:ja;
const addLabel=computed(()=>t(grammar.value?'languageGrammarAdd':'tipSectionAdd'));
const calendar=ref(''),invalid=ref(false),notice=ref('');
const at=computed(()=>parseJstLocalDateTime(calendar.value));
const reservable=computed(()=>!invalid.value&&at.value!==null&&props.now!==null&&at.value>props.now);
const newItem=computed(()=>opened.value&&!source.value);
const rows=computed<Array<AdminEditorNode|null>>(()=>{
  if(newItem.value)return [...props.sections,null];
  // Keep a conflicting draft reachable even if another editor removed its saved row.
  const active=source.value;
  if(active && !props.sections.some(item=>item.id===active.id))return [...props.sections,active];
  return props.sections;
});
const fieldRef=(el:unknown)=>{field.value=el instanceof HTMLInputElement?el:null;};
const opener=ref<HTMLButtonElement>();
const opened=ref(false);
const source=ref<AdminEditorTarget|null>(null);
const title=ref(''),body=ref('');
const working=ref(false),unconfirmed=ref(false),saved=ref(false);
const error=ref('');
const titleErrorId=useId();
const validateTitle=ref(false);
const titleError=computed(()=>validateTitle.value && !title.value.trim()
  ? t('studioRequiredField').replace('{field}',t(grammar.value?'readerKindGrammar':'presetName')) : '');
const contentDirty=computed(()=>opened.value && (title.value!==(source.value?.draft.title??'') ||
  body.value!==(source.value?.draft.body??'') || unconfirmed.value));
const timeDirty=computed(()=>!!source.value&&(calendar.value!==savedSchedule(source.value)||invalid.value));
const dirty=computed(()=>contentDirty.value||timeDirty.value);
// A missing order receipt is not an unsaved child body. Resolve it by GET
// before allowing another move, even when every child is collapsed.
const pendingOrder=shallowRef<readonly string[]|null>(null);
const locked=computed(()=>props.disabled || working.value || !!pendingOrder.value);
const changedElsewhere=computed(()=>!!source.value &&
  props.sections.find(s=>s.id===source.value?.id)?.revision!==source.value.revision);
function preventSubmit(event:KeyboardEvent) {
  if (!event.isComposing) event.preventDefault();
}
const confirmRecovery=useRecoveryConfirmation();
const recovery=useAuthorRecovery(()=>dirty.value?{base:source.value?.revision,id:source.value?.id??null,title:title.value,body:body.value,date:calendar.value,invalid:invalid.value}:null,async draft=>{
  working.value=true;
  try {
    const section=draft.id ? await readSection(draft.id) : null;
    if(section && !await confirmRecovery(draft.base,section.revision))return false;
    accept(section);title.value=draft.title;body.value=draft.body;calendar.value=draft.date??calendar.value;invalid.value=!!draft.invalid;
  } finally { working.value=false; }
});
onMounted(()=>recovery.start((grammar.value?'grammar:':'sections:')+props.seriesId+':'+props.ownerId));
function reset() {
  recovery.clearCurrent();
  pendingOrder.value=null;
  opened.value=false;calendar.value='';invalid.value=false;notice.value='';
  source.value=null;
  title.value=''; body.value=''; validateTitle.value=false;
  error.value=''; saved.value=false; unconfirmed.value=false;
}
defineExpose({dirty,working,reset,discardBackup:recovery.clearCurrent});

async function readSection(id:string):Promise<AdminEditorTarget> {
  const rows=await $fetch<AdminEditorNode[]>('/api/admin/editor-context',
    {query:{mode:'edit',seriesId:props.seriesId,kind:props.kind,id}});
  const section=rows.find(row=>row.id===id && row.editable && row.kind===props.kind && row.parentId===props.ownerId);
  if(!section || typeof section.draft.body!=='string') throw new Error('Missing setting section');
  return section as AdminEditorTarget;
}
function accept(section:AdminEditorTarget|null) {
  source.value=section;
  calendar.value=section?savedSchedule(section):'';invalid.value=false;
  title.value=section?.draft.title??'';
  body.value=section?.draft.body??'';
  opened.value=true;
}
async function open(event:MouseEvent,id?:string) {
  if(id&&id===source.value?.id)return close();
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
  if(locked.value || !contentDirty.value || unconfirmed.value || changedElsewhere.value)return;
  const original=source.value;notice.value='';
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
          body:{kind:props.kind,parentId:props.ownerId,content}});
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
    const keep=timeDirty.value,when=calendar.value,bad=invalid.value;
    accept(section);
    if(keep){calendar.value=when;invalid.value=bad;}
    report(section);
    saved.value=true;
  } catch {
    unconfirmed.value=true;
    error.value=t('studioPostUpdateRefreshError');
  } finally { working.value=false; }
}

async function refreshChildren(){
  const rows=await $fetch<AdminEditorNode[]>('/api/admin/editor-context',{query:{
    mode:'edit',seriesId:props.seriesId,kind:grammar.value?'language':'tip',id:props.ownerId,
  }});
  if(!rows.some(row=>row.id===props.ownerId&&row.editable))throw new Error('Parent unavailable');
  const items=rows.filter(row=>row.kind===props.kind&&row.parentId===props.ownerId).sort((a,b)=>a.order-b.order);
  emit('refreshed',items);
  return items;
}
async function run(work:()=>Promise<void>){
  working.value=true;error.value='';notice.value='';saved.value=false;
  try{await work();}
  catch(cause){
    error.value=localizeMutationError(cause,language.value,t,t('studioPostUpdateRefreshError'),t('apiMutationResultUnknown'));
    if(error.value===t('apiMutationResultUnknown'))unconfirmed.value=true;
  }finally{working.value=false;}
}
async function verifyOrder(explicit:boolean){
  const ids=pendingOrder.value;
  if(!ids)return;
  try{
    const actual=await refreshChildren();
    const matches=ids.length===actual.length&&actual.every((n,i)=>n.id===ids[i]);
    if(!matches&&!explicit){error.value=t('orderReloadFailed');return;}
    if(source.value&&actual.some(n=>n.id===source.value?.id)){
      accept(await readSection(source.value.id));
    }
    pendingOrder.value=null;
    if(matches)notice.value=t(explicit?'orderVerified':'orderSaved');
    else error.value=label('指定した順序とは異なります。現在の表示順を確認してください。',
      'The current order differs from your selection. Review the refreshed list.');
  }catch{error.value=t('orderReloadFailed');}
}
async function checkOrder(){
  if(working.value||props.disabled||!pendingOrder.value)return;
  working.value=true;error.value='';
  try{await verifyOrder(true);}finally{working.value=false;}
}
async function move(item:AdminEditorNode,delta:-1|1){
  if(locked.value||dirty.value||changedElsewhere.value)return;
  const siblings=props.sections;
  const ids=adjacentMove(siblings.map(n=>n.id),item.id,delta);
  if(!ids||!await confirm(t(siblings.some(n=>n.published)?'orderConfirmPublished':'orderConfirmPrivate'),
    [props.ownerTitle+' - '+childKind.value,
      ...ids.map((id,i)=>(i+1)+'. '+siblings.find(n=>n.id===id)!.draft.title)],{cancel:t('dialogCancel'),accept:t('orderApply')}))return;
  if(locked.value||dirty.value||changedElsewhere.value)return;
  working.value=true;error.value='';notice.value='';saved.value=false;
  try{
    await $fetch('/api/admin/order',{method:'POST',body:{kind:props.kind,parentId:props.ownerId,orderedIds:ids,
      expectedRevisions:Object.fromEntries(siblings.map(n=>[n.id,n.revision]))}});
    pendingOrder.value=ids;
    await verifyOrder(false);
  }catch(cause){
    if(isMutationOutcomeUnknown(cause))pendingOrder.value=ids;
    error.value=localizeMutationError(cause,language.value,t,t('orderSaveFailed'),t('apiMutationResultUnknown'));
  }finally{working.value=false;}
}
async function remove(){
  const node=source.value;
  if(!node||locked.value||dirty.value||changedElsewhere.value||!canSoftDeleteOwnState(node)||
    !await confirm(t('studioSoftDeleteConfirm'),[childTarget(node)],'delete'))return;
  await run(async()=>{
    await $fetch('/api/admin/nodes/'+node.id+'/soft-delete',{method:'POST',body:{expectedRevision:node.revision}});
    if((await refreshChildren()).some(n=>n.id===node.id)){error.value=t('studioPostUpdateRefreshError');return;}
    reset();notice.value=t('studioSoftDeleted');
  });
}
async function publish(action:'immediate'|'reserve'|'hide'){
  const node=source.value;
  if(!node||locked.value||contentDirty.value||changedElsewhere.value||unconfirmed.value)return;
  const reserve=action==='reserve',hide=action==='hide';
  if(reserve&&!reservable.value||!hide&&!reserve&&timeDirty.value&&calendar.value||invalid.value)return;
  const plan=planPublication(node,hide?'hide':node.published&&!node.isPublic?'show':'publish',hide||reserve?calendar.value:'',invalid.value);
  if(!plan)return;
  const acceptCaption=hide?t('studioHide'):reserve?label('公開予約','Schedule publication'):label('今すぐ公開','Publish now');
  const targets=[childTarget(node,reserve?calendar.value:'')];
  if(!await confirm(t(hide?'pubConfirmHide':node.published?'pubConfirmApply':'pubConfirmPublish'),targets,
    {cancel:t('dialogCancel'),accept:acceptCaption,danger:hide}))return;
  await run(async()=>{
    const response=await $fetch<PublicationResult>('/api/admin/nodes/'+node.id+'/'+plan.endpoint,
      {method:'POST',body:reserve?{...plan.body,reservation:true}:plan.body});
    const updated=await readSection(node.id);
    if(!matchesPublication(plan,response,updated)){unconfirmed.value=true;error.value=t('studioPostUpdateRefreshError');return;}
    const keep=hide&&timeDirty.value,when=calendar.value;
    accept(updated);report(updated);
    if(keep)calendar.value=when;
    notice.value=t(publicationSuccess(plan,props.now,hide?'pubResultHide':node.isPublic?'pubResultApply':'pubResultPublish'));
  });
}
</script>

<template>
  <section :class="grammar?'language-grammar-list':'tip-section-list'">
    <div class="child-heading">
      <h3>{{ t(grammar?'readerKindGrammar':'tipSections') }}</h3>
      <CollectionAddButton class="child-add" :label="addLabel" :disabled="locked||newItem" @click="open($event)" />
    </div>
    <AuthorRecoveryNotice :recovery="recovery" :disabled="locked" />
    <p v-if="(!opened||pendingOrder)&&error" class="error-text" role="alert">{{ error }}</p>
    <ActionButton v-if="pendingOrder" :disabled="working||disabled" @click="checkOrder">{{ t('orderCheck') }}</ActionButton>
    <p v-if="notice" role="status" class="status-success">{{ notice }}</p>
    <p v-if="!rows.length" class="note">{{ t('studioEmpty') }}</p>
    <ol v-else>
      <li v-for="(section,index) in rows" :key="section?.id??'create'" :data-child="section?.id">
        <div v-if="section" class="child-row">
          <button class="child-name" type="button" :aria-expanded="section.id===source?.id" :disabled="locked"
            @click="open($event,section.id)"><i class="bi" :class="section.id===source?.id?'bi-chevron-up':'bi-chevron-down'" aria-hidden="true" />{{ section.draft.title }}</button>
          <small><PublicationStatus :value="toneFor(section)">{{ statusFor(section) }}</PublicationStatus></small>
          <AdjacentOrderButtons :index="index" :count="sections.length" :target-label="section.draft.title"
            :disabled="locked||dirty||changedElsewhere" @move="move(section,$event)" />
        </div>
        <fieldset v-if="opened&&section?.id===source?.id" class="section-draft collection-content" :disabled="locked">
          <legend class="visually-hidden">{{ source?.draft.title??addLabel }}</legend>
          <label>{{ grammar?t('readerKindGrammar'):t('presetName') }}
            <input :ref="fieldRef" v-model="title" data-field="title" aria-required="true" @keydown.enter="preventSubmit"
              :aria-invalid="titleError?'true':undefined" :aria-describedby="titleError?titleErrorId:undefined" @input="saved=false" />
          </label>
          <p v-if="titleError" :id="titleErrorId" class="error-text" role="alert">{{ titleError }}</p>
          <label>{{ grammar?label('文法解説','Grammar description'):t('sectionBody') }}
            <textarea v-model="body" data-field="body" rows="7" @input="saved=false" />
          </label>
          <p v-if="!pendingOrder&&(error||changedElsewhere)" class="error-text" role="alert">{{ error||t('apiErrorConflict') }}</p>
          <p v-else-if="saved" role="status">{{ grammar?label('文法を保存しました。','Grammar saved.'):t('sectionSaved') }}</p>
          <div class="section-actions">
            <ActionButton @click="close">{{ t('sectionClose') }}</ActionButton>
            <ActionButton v-if="source&&canSoftDeleteOwnState(source)" tone="danger" icon
              :aria-label="source.draft.title+' '+t('studioSoftDelete')" :disabled="dirty||changedElsewhere" @click="remove"><i class="bi bi-trash3" aria-hidden="true" /></ActionButton>
            <ActionButton variant="solid" :disabled="!contentDirty||changedElsewhere||unconfirmed"
              @click="save">{{ grammar?label('文法を保存','Save grammar'):t('sectionSave') }}</ActionButton>
          </div>
          <template v-if="source">
            <h4>{{ label('公開日時','Publication date') }}</h4>
            <p v-if="source.published&&source.publicSince!==null&&now!==null&&(source.publicSince<=now||source.live)">
              {{ label('前回の公開日時：','Previous publication:') }}
              {{ formatJstSeconds(source.publicSince>now&&source.live?source.live.since:source.publicSince) }} JST
            </p>
            <JstDateTimeField v-model="calendar" :label="source.draft.title+' '+t('studioPublicStartDate')+' JST'" @invalid="invalid=$event" />
            <p v-if="invalid" role="alert">{{ t('studioPublicationDateFormat') }}</p>
            <div class="section-actions">
              <ActionButton :disabled="!timeDirty" @click="calendar=savedSchedule(source);invalid=false">{{ label('日付をリセット','Reset date') }}</ActionButton>
              <ActionButton v-if="source.isPublic" tone="danger" :disabled="invalid||contentDirty||changedElsewhere" @click="publish('hide')">{{ t('studioHide') }}</ActionButton>
              <ActionButton :variant="!reservable ? 'solid' : 'outline'" :disabled="invalid||contentDirty||changedElsewhere||!!(timeDirty&&calendar)" @click="publish('immediate')">{{ label('今すぐ公開','Publish now') }}</ActionButton>
              <ActionButton :variant="reservable ? 'solid' : 'outline'" :disabled="contentDirty||changedElsewhere||!reservable" @click="publish('reserve')">{{ label('公開予約','Schedule publication') }}</ActionButton>
            </div>
          </template>
        </fieldset>
      </li>
    </ol>
    <CollectionAddButton v-if="sections.length" append class="child-end" :label="addLabel+label('（末尾）',' at end')"
      :disabled="locked||newItem" @click="open($event)" />
  </section>
</template>

<style scoped>
.tip-section-list,.language-grammar-list {margin-block:1rem;min-width:0;border-top:1px solid var(--color-border-base);}
.child-heading,.child-row,.section-actions {display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap;}
.child-row {padding-block:.25rem;}
.child-name {display:flex;gap:var(--space-action-gap);align-items:center;min-height:44px;min-width:0;flex:1 1 9rem;background:transparent;color:inherit;border:0;text-align:left;overflow-wrap:anywhere;cursor:pointer;}
.child-end {display:flex;width:100%;justify-content:center;}
ol {padding:0;list-style:none;}
li {overflow-wrap:anywhere;border-top:1px solid var(--color-border-base);}
.section-actions {justify-content:flex-end;}
.section-draft {width:100%;}
label {display:block;margin-block:.75rem;}
</style>
