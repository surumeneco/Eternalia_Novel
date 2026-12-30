import type { AdminGridNode, AdminManagementNode } from '@eternalia/contracts';
import type { ReaderKind } from '~/types/reader';
import { isManualOrderKind } from '~/utils/admin-node-route';
import { adjacentMove, groupOrder, sameSiblings } from '~/utils/grid-order';
import { localizeMutationError } from '~/utils/api-error-localization';

type OrderDraft = { parentId:string|null; ids:string[]; baseline:AdminManagementNode[] };

export function useGridOrder(
  scope: {kind:ReaderKind; seriesId?:string},
  nodes: ComputedRef<AdminGridNode[]>,
  filtered: ComputedRef<AdminGridNode[]>,
  refresh: () => Promise<void>,
) {
  const { t,language } = useUiLocale();
  const { confirm } = useAppDialog();
  const draft=shallowRef<OrderDraft|null>(null);
  const busy=ref(false), failure=ref(''), success=ref('');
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
    return busy.value || !supported.value || groups.value.get(n.id)?.partial !== false ||
      (!!draft.value && draft.value.parentId!==n.parentId);
  }
  function reset() {
    draft.value=null;
    failure.value='';
    success.value='';
  }
  async function move(node:AdminGridNode, delta:-1|1) {
    if(locked(node))return;
    busy.value=true;
    failure.value=success.value='';
    try {
      const parentId=node.parentId;
      let current=draft.value;
      if(!current) {
        const query=new URLSearchParams({kind:scope.kind});
        if (scope.kind!=='series') {
          if(!parentId||!scope.seriesId)return;
          query.set('seriesId',scope.seriesId);
          query.set('parentId',parentId);
        }
        const response=await $fetch<AdminManagementNode[]>('/api/admin/order?'+query.toString());
        const baseline=response.filter(n=>n.parentId===parentId&&n.kind===scope.kind)
          .sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
        const visible=records.value.filter(n=>n.parentId===parentId);
        if (!sameSiblings(baseline,visible)) { failure.value=t('apiErrorConflict'); return; }
        current={parentId,baseline,ids:baseline.map(n=>n.id)};
      }
      const ids=adjacentMove(current.ids,node.id,delta);
      if(ids) draft.value=ids.every((id,i)=>id===current.baseline[i]?.id)?null:{...current,ids};
    } catch {
      failure.value=t('orderLoadError');
    } finally {
      busy.value=false;
    }
  }
  async function apply(context:string) {
    const change=draft.value;
    if (!change || busy.value) return;
    const {parentId,baseline,ids}=change;
    const published=baseline.some(n=>n.published &&
      (n.published.parentId!==undefined?n.published.parentId:n.parentId)===parentId);
    const names=new Map(baseline.map(n=>[n.id,n.draft.title]));
    if(!await confirm(t(published?'orderConfirmPublished':'orderConfirmPrivate'),
      [context,...ids.map((id,i)=>(i+1)+'. '+names.get(id))],
      {cancel:t('dialogCancel'),accept:t('orderApply')}) || draft.value!==change)return;
    failure.value='';
    busy.value=true;
    try {
      await $fetch('/api/admin/order',{method:'POST',body:{
        kind:scope.kind,parentId,orderedIds:ids,expectedRevisions:Object.fromEntries(baseline.map(n=>[n.id,n.revision])),
      }});
      draft.value=null;
      await refresh();
      const actual=records.value.filter(n=>n.parentId===parentId);
      if (actual.length===ids.length&&actual.every((n,i)=>n.id===ids[i])) success.value=t('orderSaved');
      else failure.value=t('orderReloadFailed');
    } catch(error) {
      failure.value=localizeMutationError(error,language.value,t,t('orderSaveFailed'),t('apiMutationResultUnknown'));
    } finally { busy.value=false; }
  }
  async function canLeave(){
    if (busy.value) return false;
    if (!draft.value) return true;
    return confirm(t('orderDiscard'),undefined,'discard');
  }
  onBeforeRouteLeave(canLeave);
  onBeforeRouteUpdate(async(to,from)=>{
    if(to.path===from.path)return true;
    if(!await canLeave())return false;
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
  return { draft,busy,failure,success,records,supported,groups,partial,locked,reset,move,apply };
}
