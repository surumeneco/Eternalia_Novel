<script setup lang="ts">
import { fetchEditorSnapshot } from '~/utils/admin-editor-snapshot';
import type { AdminEditorNode, AdminEditorTarget } from '@eternalia/contracts';
import { canSoftDeleteOwnState } from '@eternalia/contracts';
import { matchesPublication, planPublication, publicationSuccess, savedSchedule, type PublicationResult } from '~/utils/publication-update';
import type { usePublicationLabels } from '~/composables/usePublicationLabels';
import { snapshotActionMessages } from '~/utils/publication-action';
import { isAutosaveRevisionConflict } from '~/utils/chapter-autosave';
import { parseJstLocalDateTime, formatJstSeconds } from '~/utils/jst-publication-time';
import { adjacentMove } from '~/utils/grid-order';
import { isMutationOutcomeUnknown, localizeMutationError } from '~/utils/api-error-localization';

const props = defineProps<{
  seriesId:string; ownerId:string; ownerPath:string[]; kind:'tipSection'|'grammar'; now:number|null; sections:AdminEditorNode[];
  disabled:boolean; canReview:boolean; focusId?:string;
  titleFor:(section:AdminEditorNode)=>string;
  publication:(section:AdminEditorNode)=>ReturnType<ReturnType<typeof usePublicationLabels>['publication']>;
}>();
const emit = defineEmits<{saved:[section:AdminEditorNode,sampled:number|null]; refreshed:[children:AdminEditorNode[],sampled:number|null]}>();
const { t, language } = useUiLocale();
const { confirm, current:dialog, resolve } = useAppDialog();
const list=ref<HTMLOListElement|null>(null);
const dateOpen=ref(false);
const dateId=useId();
const conflict=ref(false);
const backupRevision=ref<number>();
const quickAction=(node:AdminEditorNode,text:string)=>text+' - '+childKind.value+' '+props.titleFor(node);
const field=ref<HTMLInputElement|null>(null);
const grammar=computed(()=>props.kind==='grammar');
const childKind=computed(()=>t(grammar.value?'readerKindGrammar':'tipSection'));
function childTarget(node:AdminEditorNode,when=''){
  return {path:props.ownerPath,text:childKind.value+' '+props.titleFor(node)+(when?' - '+formatJstSeconds(when)+' JST':'')};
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
const changedElsewhere=computed(()=>conflict.value || !!source.value &&
  props.sections.find(s=>s.id===source.value?.id)?.revision!==source.value.revision);
function preventSubmit(event:KeyboardEvent) {
  if (!event.isComposing) event.preventDefault();
}
const confirmRecovery=useRecoveryConfirmation();
const conflictMessage=computed(()=>{
  if(!source.value)return '';
  const target=childKind.value+'「'+props.titleFor(source.value)+'」';
  return label(target+'を保存できませんでした。別の編集で更新されています。',
    'Could not save '+childKind.value+' “'+props.titleFor(source.value)+'”. Another edit has changed it.');
});
const recovery=useAuthorRecovery(()=>dirty.value?{base:backupRevision.value,id:source.value?.id??null,title:title.value,body:body.value,date:calendar.value,invalid:invalid.value}:null,async draft=>{
  working.value=true;
  try {
    const loaded=draft.id ? await readSection(draft.id) : null;
    const section=loaded?.section??null;
    if(section && !await confirmRecovery(draft.base,section.revision))return false;
    reset();
    accept(section);
    if(loaded)report(loaded.section,loaded.sampled);
    title.value=draft.title;body.value=draft.body;calendar.value=draft.date??calendar.value;invalid.value=!!draft.invalid;
    dateOpen.value=timeDirty.value;
    conflict.value=!!section && draft.base!==section.revision && contentDirty.value;
    // Restoring the same input again must not silently clear its review requirement.
    if(conflict.value)backupRevision.value=draft.base;
  } finally { working.value=false; }
});
onMounted(()=>{
  void recovery.start((grammar.value?'grammar:':'sections:')+props.seriesId+':'+props.ownerId);
  watch(()=>props.focusId,focusSection,{immediate:true});
});
async function focusSection(id?:string){
  if(!id || id===source.value?.id)return;
  // A link carries a hint, never permission to open a different parent's child.
  if(!props.sections.some(section=>section.id===id)){
    error.value=t('apiErrorNotFound');
    return;
  }
  await open(null,id);
}
function reset() {
  recovery.clearCurrent();
  pendingOrder.value=null;
  opened.value=false;dateOpen.value=false;conflict.value=false;calendar.value='';invalid.value=false;notice.value='';
  source.value=null;
  title.value=''; body.value=''; validateTitle.value=false;
  error.value=''; saved.value=false; unconfirmed.value=false;
}
const discardTarget=computed(()=>source.value?childTarget(source.value):{
  path:props.ownerPath,text:[addLabel.value,title.value.trim()].filter(Boolean).join(' - '),
});
defineExpose({dirty,working,reset,discardTarget,discardBackup:recovery.clearCurrent});

async function readSection(id:string) {
  const {nodes:rows,sampled}=await fetchEditorSnapshot({mode:'edit',seriesId:props.seriesId,kind:props.kind,id});
  const section=rows.find(row=>row.id===id && row.editable && row.kind===props.kind && row.parentId===props.ownerId);
  if(!section || typeof section.draft.body!=='string') throw new Error('Missing setting section');
  return {section:section as AdminEditorTarget,sampled};
}
function accept(section:AdminEditorTarget|null) {
  source.value=section;conflict.value=false;backupRevision.value=section?.revision;
  calendar.value=section?savedSchedule(section):'';invalid.value=false;
  title.value=section?.draft.title??'';
  body.value=section?.draft.body??'';
  opened.value=true;
}
async function open(event:MouseEvent|null,id?:string) {
  if(id&&id===source.value?.id)return close();
  const trigger=event ? event.currentTarget as HTMLButtonElement :
    Array.from(list.value?.querySelectorAll<HTMLButtonElement>('.child-name')??[])
      .find(button=>button.closest('li')?.dataset.child===id);
  if(locked.value || (dirty.value && !await confirm(t('sectionDiscard'), [discardTarget.value], 'discard')))return;
  working.value=true;
  try {
    const loaded=id ? await readSection(id) : null;
    reset();
    accept(loaded?.section??null);
    if(loaded)report(loaded.section,loaded.sampled);
    opener.value=trigger;
  } catch {
    error.value=t('studioLibraryLoadError');
  } finally {
    working.value=false;
    await nextTick();
    if(!event && source.value?.id===id){
      trigger?.scrollIntoView({block:'start',behavior:'instant'});
      field.value?.focus({preventScroll:true});
    }else field.value?.focus();
  }
}
async function close() {
  if(locked.value || (dirty.value && !await confirm(t('sectionDiscard'), [discardTarget.value], 'discard')))return;
  reset();
  await nextTick();
  opener.value?.focus();
}
function report(section:AdminEditorTarget,sampled:number|null) {
  // Only the edited section's summary can change in the parent's context.
  emit('saved',{...section,draft:{title:section.draft.title,details:{}}},sampled);
}
let comparisonId:number|undefined;
function dismissComparison(){
  if(comparisonId!==undefined&&dialog.value?.id===comparisonId)resolve(false);
}
watch(()=>props.canReview,allowed=>{if(!allowed)dismissComparison();},{flush:'sync'});
onBeforeUnmount(dismissComparison);
async function reviewLatest(){
  const previous=source.value;
  if(!previous||!changedElsewhere.value||!props.canReview||locked.value||unconfirmed.value||dialog.value)return;
  const active=()=>props.canReview && previous===source.value && !!list.value?.isConnected;
  working.value=true;error.value='';
  try{
    const {section:remote}=await readSection(previous.id);
    if(!active()||dialog.value)return;
    const overwrite=contentDirty.value && !!title.value.trim();
    const question=confirm(overwrite
      ?label('最新の下書きを手元の入力で上書きしますか？','Overwrite the latest draft with your input?')
      :label('最新の下書きを確認してください。','Review the latest draft.'),[
      childTarget(previous),
      label('最新の下書き','Latest draft')+'\n'+remote.draft.title+'\n'+remote.draft.body,
      label('手元の入力','Your input')+'\n'+title.value+'\n'+body.value,
    ],{cancel:label('入力を保持して戻る','Keep my input and go back'),
      accept:overwrite?t('dialogOverwrite'):label('入力欄へ移動','Go to form'),danger:overwrite});
    const request=dialog.value as {id:number}|null;
    comparisonId=request?.id;
    if(!await question||!active())return;
    if(!overwrite){
      working.value=false;
      await nextTick();field.value?.focus();
      return;
    }
    working.value=false;
    await save(remote);
  }catch{
    if(active())error.value=label('最新の下書きを確認できませんでした。入力を保持しています。','Could not check the latest draft. Your input is retained.');
  }finally{comparisonId=undefined;working.value=false;}
}
async function save(reviewed?:AdminEditorTarget) {
  if(locked.value || !contentDirty.value || unconfirmed.value || (changedElsewhere.value&&!reviewed))return;
  const original=reviewed??source.value;notice.value='';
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
      if(original&&isAutosaveRevisionConflict(cause)){conflict.value=true;return;}
      const message=localizeMutationError(cause,language.value,t,t('studioSaveError'),t('apiMutationResultUnknown'));
      unconfirmed.value=message===t('apiMutationResultUnknown');
      error.value=message;
      return;
    }
    const {section,sampled}=await readSection(id);
    if(section.revision!==(original?.revision??0)+1 || section.draft.title!==content.title ||
        section.draft.body!==content.body || (!original && (section.published||section.isPublic))) {
      unconfirmed.value=true;
      error.value=t('apiMutationResultUnknown');
      return;
    }
    const keep=timeDirty.value,when=calendar.value,bad=invalid.value;
    accept(section);
    if(keep){calendar.value=when;invalid.value=bad;}
    report(section,sampled);
    saved.value=true;
  } catch {
    unconfirmed.value=true;
    error.value=t('studioPostUpdateRefreshError');
  } finally { working.value=false; }
}

async function refreshChildren(){
  const {nodes:rows,sampled}=await fetchEditorSnapshot({
    mode:'edit',seriesId:props.seriesId,kind:grammar.value?'language':'tip',id:props.ownerId,
  });
  if(!rows.some(row=>row.id===props.ownerId&&row.editable))throw new Error('Parent unavailable');
  const items=rows.filter(row=>row.kind===props.kind&&row.parentId===props.ownerId).sort((a,b)=>a.order-b.order);
  emit('refreshed',items,sampled);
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
      const {section,sampled}=await readSection(source.value.id);
      accept(section);
      report(section,sampled);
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
    [{path:props.ownerPath,text:childKind.value},
      ...ids.map((id,i)=>(i+1)+'. '+props.titleFor(siblings.find(n=>n.id===id)!))],{cancel:t('dialogCancel'),accept:t('orderApply')}))return;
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
async function remove(node:AdminEditorNode){
  const active=node.id===source.value?.id;
  if(locked.value || (active&&(dirty.value||changedElsewhere.value)) || !canSoftDeleteOwnState(node)||
    !await confirm(t('studioSoftDeleteConfirm') + ' ' + t('studioDeleteEffect'),[childTarget(node)],'delete'))return;
  if(locked.value || !props.sections.some(row=>row.id===node.id&&row.revision===node.revision))return;
  const index=props.sections.findIndex(row=>row.id===node.id);
  await run(async()=>{
    await $fetch('/api/admin/nodes/'+node.id+'/soft-delete',{method:'POST',body:{expectedRevision:node.revision}});
    if((await refreshChildren()).some(n=>n.id===node.id)){error.value=t('studioPostUpdateRefreshError');return;}
    if(active)reset();
    notice.value=t('studioSoftDeleted');
  });
  await nextTick();
  const remaining=list.value?.querySelectorAll<HTMLButtonElement>('.child-name');
  if(remaining?.length)remaining[Math.min(index,remaining.length-1)]?.focus();
  else addButton.value?.focus();
}
const addButton=ref<{focus:()=>void}|null>(null);
async function publish(action:'immediate'|'reserve'|'hide'){
  const node=source.value;
  if(!node||locked.value||contentDirty.value||changedElsewhere.value||unconfirmed.value)return;
  const reserve=action==='reserve',hide=action==='hide';
  if(reserve&&!reservable.value||!hide&&!reserve&&timeDirty.value&&calendar.value||invalid.value)return;
  const plan=planPublication(node,hide?'hide':node.published&&!node.isPublic?'show':'publish',hide||reserve?calendar.value:'',invalid.value);
  if(!plan)return;
  const acceptCaption=hide?t('studioHide'):reserve?label('公開予約','Schedule publication'):label('今すぐ公開','Publish now');
  const targets=[childTarget(node,reserve?calendar.value:'')];
  const messages=snapshotActionMessages(node);
  if(!await confirm(t(hide?'pubConfirmHide':messages.confirmation),targets,
    {cancel:t('dialogCancel'),accept:acceptCaption,danger:hide}))return;
  await run(async()=>{
    const response=await $fetch<PublicationResult>('/api/admin/nodes/'+node.id+'/'+plan.endpoint,
      {method:'POST',body:reserve?{...plan.body,reservation:true}:plan.body});
    const {section:updated,sampled}=await readSection(node.id);
    if(!matchesPublication(plan,response,updated)){unconfirmed.value=true;error.value=t('studioPostUpdateRefreshError');return;}
    const keep=hide&&timeDirty.value,when=calendar.value;
    accept(updated);report(updated,sampled);
    if(keep)calendar.value=when;
    notice.value=t(publicationSuccess(plan,sampled,hide?'pubResultHide':messages.success));
  });
}
</script>

<template>
  <section :class="grammar?'language-grammar-list':'tip-section-list'">
    <div class="child-heading">
      <h3>{{ t(grammar?'readerKindGrammar':'tipSections') }}</h3>
      <CollectionAddButton ref="addButton" class="child-add" :label="addLabel" :disabled="locked||newItem" @click="open($event)" />
    </div>
    <AuthorRecoveryNotice :recovery="recovery" :disabled="locked" />
    <p v-if="(!opened||pendingOrder)&&error" class="error-text" role="alert">{{ error }}</p>
    <ActionButton v-if="pendingOrder" :disabled="working||disabled" @click="checkOrder">{{ t('orderCheck') }}</ActionButton>
    <p v-if="notice" role="status" class="status-success">{{ notice }}</p>
    <p v-if="!rows.length" class="note">{{ t('studioEmpty') }}</p>
    <ol v-else ref="list">
      <li v-for="(section,index) in rows" :key="section?.id??'create'" :data-child="section?.id">
        <div v-if="section" class="child-row">
          <button class="child-name" type="button" :aria-expanded="section.id===source?.id" :disabled="locked"
            @click="open($event,section.id)"><i class="bi" :class="section.id===source?.id?'bi-chevron-down':'bi-chevron-right'" aria-hidden="true" />{{ titleFor(section) }}</button>
          <EditorPublicationStatus :status="publication(section)" />
          <div class="child-tools">
            <AdjacentOrderButtons :index="index" :count="sections.length" :target-label="titleFor(section)"
              :disabled="locked||dirty||changedElsewhere" @move="move(section,$event)" />
            <ActionButton v-if="canSoftDeleteOwnState(section)" tone="danger" icon
              :aria-label="quickAction(section,t('studioSoftDelete'))" :title="quickAction(section,t('studioSoftDelete'))"
              :disabled="locked || section.id===source?.id && (dirty||changedElsewhere)" @click="remove(section)">
              <i class="bi bi-trash3" aria-hidden="true" />
            </ActionButton>
          </div>
        </div>
        <fieldset v-if="opened&&section?.id===source?.id" class="section-draft collection-content" :disabled="locked">
          <legend class="visually-hidden">{{ source?titleFor(source):addLabel }}</legend>
          <label>{{ grammar?t('readerKindGrammar'):t('presetName') }}
            <input :ref="fieldRef" v-model="title" data-field="title" aria-required="true" @keydown.enter="preventSubmit"
              :aria-invalid="titleError?'true':undefined" :aria-describedby="titleError?titleErrorId:undefined" @input="saved=false" />
          </label>
          <p v-if="titleError" :id="titleErrorId" class="error-text" role="alert">{{ titleError }}</p>
          <label>{{ grammar?label('文法解説','Grammar description'):t('sectionBody') }}
            <textarea v-model="body" data-field="body" rows="7" @input="saved=false" />
          </label>
          <p v-if="!pendingOrder&&(error||changedElsewhere)" class="error-text" role="alert">{{ error||conflictMessage }}</p>
          <p v-else-if="saved" role="status">{{ grammar?label('文法を保存しました。','Grammar saved.'):t('sectionSaved') }}</p>
          <ActionButton v-if="changedElsewhere" :disabled="!canReview||unconfirmed" @click="reviewLatest">
            {{ label('最新の下書きを確認','Review latest draft') }}
          </ActionButton>
          <div class="section-actions">
            <ActionButton @click="close">{{ t('sectionClose') }}</ActionButton>
            <ActionButton variant="solid" :disabled="!contentDirty||changedElsewhere||unconfirmed"
              @click="save()">{{ grammar?label('文法を保存','Save grammar'):t('sectionSave') }}</ActionButton>
          </div>
          <template v-if="source">
            <div class="section-actions child-publication">
              <ActionButton icon :aria-label="quickAction(source,label('公開日時','Publication date'))"
                :aria-expanded="dateOpen" :aria-controls="dateOpen?dateId:undefined" :title="label('公開日時','Publication date')"
                @click="dateOpen=!dateOpen"><i class="bi bi-calendar-plus" aria-hidden="true" /></ActionButton>
              <ActionButton icon :aria-label="quickAction(source,label('原稿を公開','Publish draft'))"
                :title="label('原稿を公開','Publish draft')" :disabled="invalid||contentDirty||changedElsewhere||!!(timeDirty&&calendar)"
                @click="publish('immediate')"><i class="bi bi-broadcast" aria-hidden="true" /></ActionButton>
              <ActionButton tone="danger" icon :aria-label="quickAction(source,t('studioHide'))" :title="t('studioHide')"
                :disabled="!source.isPublic||invalid||contentDirty||changedElsewhere" @click="publish('hide')">
                <i class="bi bi-ban" aria-hidden="true" />
              </ActionButton>
            </div>
            <section v-if="dateOpen" :id="dateId" class="child-date">
              <h4>{{ label('公開日時','Publication date') }}</h4>
              <p v-if="source.published&&source.publicSince!==null&&now!==null&&(source.publicSince<=now||source.live)">
                {{ label('前回の公開日時：','Previous publication:') }}
                {{ formatJstSeconds(source.publicSince>now&&source.live?source.live.since:source.publicSince) }} JST
              </p>
              <JstDateTimeField v-model="calendar" :label="quickAction(source,t('studioPublicStartDate')+' JST')"
                @invalid="invalid=$event" @keydown.enter="preventSubmit" />
              <p v-if="invalid" role="alert">{{ t('studioPublicationDateFormat') }}</p>
              <p v-else-if="timeDirty&&calendar&&!reservable" role="status" class="note">
                {{ label('予約には未来の日時を指定してください。','Choose a future date to schedule publication.') }}
              </p>
              <div class="section-actions date-actions">
                <ActionButton class="reset-date" :aria-label="quickAction(source,label('日付をリセット','Reset date'))"
                  :disabled="!timeDirty" @click="calendar=savedSchedule(source);invalid=false">{{ label('日付をリセット','Reset date') }}</ActionButton>
                <ActionButton :variant="!reservable ? 'solid' : 'outline'" :aria-label="quickAction(source,label('今すぐ公開','Publish now'))"
                  :disabled="invalid||contentDirty||changedElsewhere||!!(timeDirty&&calendar)" @click="publish('immediate')">{{ label('今すぐ公開','Publish now') }}</ActionButton>
                <ActionButton :variant="reservable ? 'solid' : 'outline'" :aria-label="quickAction(source,label('公開予約','Schedule publication'))"
                  :disabled="contentDirty||changedElsewhere||!reservable" @click="publish('reserve')">{{ label('公開予約','Schedule publication') }}</ActionButton>
              </div>
              <ActionButton v-if="source.published" :to="'/admin/series/'+encodeURIComponent(seriesId)+'/publication?target='+source.id">
                {{ label('公開管理で日時を変更','Edit date in publication management') }}
              </ActionButton>
            </section>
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
.child-row .publication-effective-status {flex:0 1 auto;font-size:var(--font-size-s);}
.child-tools {margin-inline-start:auto;display:flex;align-items:center;gap:var(--space-action-gap);}
.child-publication,.child-date {margin-block-start:.75rem;border-top:1px solid var(--color-border-base);padding-block-start:.75rem;}
.date-actions {margin-block:.75rem;}
.reset-date {margin-inline-end:auto;}
.child-name {display:flex;gap:var(--space-action-gap);align-items:center;min-height:44px;min-width:0;flex:1 1 9rem;background:transparent;color:inherit;border:0;text-align:left;overflow-wrap:anywhere;cursor:pointer;}
.child-end {display:flex;width:100%;justify-content:center;}
ol {padding:0;list-style:none;}
li {overflow-wrap:anywhere;border-top:1px solid var(--color-border-base);}
.section-actions {justify-content:flex-end;}
.section-draft {width:100%;}
label {display:block;margin-block:.75rem;}
</style>
