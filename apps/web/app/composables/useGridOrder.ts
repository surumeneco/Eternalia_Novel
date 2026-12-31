import type { AdminGridNode, AdminManagementNode } from '@eternalia/contracts';
import type { ReaderKind } from '~/types/reader';
import { isManualOrderKind } from '~/utils/admin-node-route';
import { adjacentMove, groupOrder, sameSiblings } from '~/utils/grid-order';
import { isMutationOutcomeUnknown, localizeMutationError } from '~/utils/api-error-localization';

type OrderDraft = { parentId:string|null; ids:string[]; baseline:AdminManagementNode[] };

type OrderBackup = Pick<OrderDraft,'parentId'|'ids'> & { revisions:Record<string,number> };

export function useGridOrder(
  scope: {kind:ReaderKind; seriesId?:string},
  nodes: ComputedRef<AdminGridNode[]>,
  filtered: ComputedRef<AdminGridNode[]>,
  ready: ComputedRef<boolean>,
  refresh: (verify?:(rows:AdminGridNode[])=>boolean) => Promise<boolean>,
) {
  const { t,language } = useUiLocale();
  const { confirm } = useAppDialog();
  const {displayTitle}=useAdminTitles(computed(()=>new Map(nodes.value.map(n=>[n.id,n]))));
  const draft=shallowRef<OrderDraft|null>(null);
  const busy=ref(false), failure=ref(''), success=ref('');
  const awaitingCheck=ref(false);
  const orderLocked=computed(()=>busy.value||awaitingCheck.value);
  const supported=computed(()=>isManualOrderKind(scope.kind));
  const records=computed(()=>{
    if (!supported.value || !draft.value) return filtered.value;
    return groupOrder(filtered.value,new Map(nodes.value.map(n=>[n.id,n])),draft.value.ids);
  });
  const groups=computed(()=>{
    const all=new Map<string|null,number>(), visible=new Map<string|null,AdminGridNode[]>();
    for(const n of nodes.value) if(n.kind===scope.kind) all.set(n.parentId,(all.get(n.parentId)??0)+1);
    for(const n of records.value) {
      const rows=visible.get(n.parentId)??[];
      rows.push(n);
      visible.set(n.parentId,rows);
    }
    const result=new Map<string,{index:number;count:number;partial:boolean}>();
    for (const [parent,rows] of visible) rows.forEach((n,index)=>result.set(n.id,{
      index,count:rows.length,partial:rows.length!==all.get(parent),
    }));
    return result;
  });
  const partial=computed(()=>supported.value && [...groups.value.values()].some(g=>g.partial));
  function locked(n:AdminGridNode) {
    return orderLocked.value || !ready.value || !supported.value || groups.value.get(n.id)?.partial !== false ||
      (!!draft.value && draft.value.parentId!==n.parentId);
  }
  function reset() {
    awaitingCheck.value=false;
    draft.value=null;
    failure.value='';
    success.value='';
  }
  // The grid deliberately omits revisions. Establish them for this complete
  // sibling set only, on first move or explicit restoration of a backup.
  async function loadGroup(parentId:string|null):Promise<OrderDraft|null>{
    const visible=filtered.value.filter(n=>n.parentId===parentId);
    if(!visible.length||groups.value.get(visible[0]!.id)?.partial!==false){
      failure.value=t('apiErrorConflict');
      return null;
    }
    const query=new URLSearchParams({kind:scope.kind});
    if(scope.kind!=='series'){
      if(!parentId||!scope.seriesId)return null;
      query.set('seriesId',scope.seriesId);
      query.set('parentId',parentId);
    }
    try {
      const response=await $fetch<AdminManagementNode[]>('/api/admin/order?'+query.toString());
      const baseline=response.filter(n=>n.parentId===parentId&&n.kind===scope.kind)
        .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
      if(!ready.value||!sameSiblings(baseline,visible)){
        failure.value=t('apiErrorConflict');
        return null;
      }
      return {parentId,baseline,ids:baseline.map(n=>n.id)};
    }catch{
      failure.value=t('orderLoadError');
      return null;
    }
  }
  const revisions=(group:OrderDraft)=>Object.fromEntries(group.baseline.map(n=>[n.id,n.revision]));
  function setOrder(group:OrderDraft,ids:string[]){
    draft.value=ids.every((id,i)=>id===group.baseline[i]?.id)?null:{...group,ids};
  }
  const confirmRecovery=useRecoveryConfirmation();
  const recovery=useAuthorRecovery<OrderBackup>(()=>draft.value?{
    parentId:draft.value.parentId,ids:draft.value.ids,revisions:revisions(draft.value),
  }:null,async backup=>{
    if(!ready.value||!supported.value||orderLocked.value)return false;
    busy.value=true;
    failure.value=success.value='';
    try{
      const current=await loadGroup(backup.parentId);
      if(!current)return false;
      const ids=new Set(backup.ids);
      if(backup.ids.length!==current.ids.length||!current.ids.every(id=>ids.has(id))){
        failure.value=t('apiErrorConflict');
        return false;
      }
      const newer=current.baseline.find(n=>backup.revisions[n.id]!==n.revision);
      if(newer&&!await confirmRecovery(backup.revisions[newer.id],newer.revision))return false;
      setOrder(current,backup.ids);
      return true;
    }finally{busy.value=false;}
  });
  const recoveryScope=computed(()=>['grid-order',scope.kind,scope.seriesId,''].join(':'));
  watch([ready,recoveryScope],([loaded,key])=>{
    if(loaded&&supported.value)void recovery.start(key);
  });

  async function move(node:AdminGridNode, delta:-1|1) {
    if(locked(node))return;
    busy.value=true;
    failure.value=success.value='';
    try {
      const current=draft.value??await loadGroup(node.parentId);
      if(!current)return;
      const ids=adjacentMove(current.ids,node.id,delta);
      if(ids)setOrder(current,ids);
    }finally{busy.value=false;}
  }
  async function verify(change:OrderDraft,explicit=false){
    let matched=false;
    const loaded=await refresh(rows=>{
      // Only read server order here. The displayed rows include the local draft.
      const actual=rows.filter(n=>n.kind===scope.kind&&n.parentId===change.parentId)
        .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
      matched=actual.length===change.ids.length&&actual.every((n,i)=>n.id===change.ids[i]);
      // A deliberate check can also establish that the original order remains.
      // A changed sibling set needs an explicit discard before replacing rows.
      return matched||(explicit&&sameSiblings(change.baseline,actual));
    });
    awaitingCheck.value=!loaded;
    if(!loaded){failure.value=t('orderReloadFailed');return;}
    if(!matched){failure.value=t('orderNotApplied');return;}
    reset();
    success.value=t(explicit?'orderVerified':'orderSaved');
  }
  async function apply(context:string|{path:string[];text:string}) {
    const change=draft.value;
    if (!ready.value || !change || orderLocked.value) return;
    if(!sameSiblings(change.baseline,filtered.value.filter(n=>n.parentId===change.parentId))){
      failure.value=t('apiErrorConflict');return;
    }
    const {parentId,baseline,ids}=change;
    const published=baseline.some(n=>n.published &&
      (n.published.parentId!==undefined?n.published.parentId:n.parentId)===parentId);
    const names=new Map(baseline.map(n=>[n.id,displayTitle(n)]));
    if(!await confirm(t(published?'orderConfirmPublished':'orderConfirmPrivate'),
      [context,...ids.map((id,i)=>(i+1)+'. '+names.get(id))],
      {cancel:t('dialogCancel'),accept:t('orderApply')}) || draft.value!==change)return;
    failure.value='';
    busy.value=true;
    try {
      await $fetch('/api/admin/order',{method:'POST',body:{
        kind:scope.kind,parentId,orderedIds:ids,expectedRevisions:revisions(change),
      }});
      await verify(change);
    } catch(error) {
      awaitingCheck.value=isMutationOutcomeUnknown(error);
      failure.value=localizeMutationError(error,language.value,t,t('orderSaveFailed'),t('apiMutationResultUnknown'));
    } finally { busy.value=false; }
  }
  async function canLeave(){
    if (busy.value) return false;
    if (!draft.value) return true;
    if(!await confirm(t('orderDiscard'),undefined,'discard'))return false;
    recovery.clearCurrent();
    return true;
  }
  async function recheck(){
    if(busy.value||!awaitingCheck.value||!draft.value)return;
    busy.value=true;
    try{await verify(draft.value,true);}
    finally{busy.value=false;}
  }
  async function reload(){
    if(busy.value)return;
    if(!draft.value){reset();await refresh();return;}
    if(!await confirm(t('orderDiscard'),undefined,'discard'))return;
    busy.value=true;
    try{
      // Even an explicit discard and reload keeps the backup until the read succeeds.
      if(await refresh(()=>true))reset();
      else failure.value=t('orderReloadFailed');
    }finally{busy.value=false;}
  }
  onBeforeRouteLeave(canLeave);
  onBeforeRouteUpdate(async(to,from)=>{
    if(to.path===from.path&&to.query.tip===from.query.tip)return true;
    if(!await canLeave())return false;
    recovery.leave();
    reset();
    return true;
  });
  function beforeUnload(event:BeforeUnloadEvent) {
    if (!busy.value&&!draft.value) return;
    event.preventDefault();
    event.returnValue='';
  }
  onMounted(()=>window.addEventListener('beforeunload',beforeUnload));
  onBeforeUnmount(()=>window.removeEventListener('beforeunload',beforeUnload));
  return { draft,busy,failure,success,records,supported,groups,partial,locked,reset,move,apply,reload,recovery,awaitingCheck,orderLocked,recheck };
}
