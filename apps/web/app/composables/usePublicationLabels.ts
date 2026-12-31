import {authorPublicationStatus} from '~/utils/author-publication-status';
import {formatJstSeconds} from '~/utils/jst-publication-time';
import type { AdminManagementNode } from '@eternalia/contracts';
type PublicationRow=Pick<AdminManagementNode,'id'|'kind'|'parentId'|'draft'|'published'|'live'|'isPublic'|'publicSince'>;
export function usePublicationLabels<T extends PublicationRow>(
  byId:ComputedRef<Map<string,T>>,now:Ref<number|null>,
){
  const {language,t}=useUiLocale();
  const word=(ja:string,en:string)=>language.value==='en'?en:ja;
  const ownColumn=computed(()=>word('公開状態','Publication'));
  const readerColumn=computed(()=>word('閲覧','Readable'));
  function labels(node:T){
    const state=authorPublicationStatus(node,byId.value,now.value);
    const visible=state.label==='pubVisible';
    const scheduled=node.published&&node.isPublic&&node.publicSince!==null&&now.value!==null&&node.publicSince>now.value;
    const first=scheduled&&!node.live;
    const ownState:'public'|'private'|'unpublished'=!node.published||first?'unpublished':node.isPublic?'public':'private';
    const own=ownState==='unpublished'?word('未公開','Unpublished'):ownState==='public'?t('pubPublic'):t('pubPrivate');
    const value=state.label==='gridStatusUnavailable'?'—':visible?word('可','Yes'):word('不可','No');
    const reason=state.label==='pubAncestorPrivate'?t(state.label)+' '+(state.ancestor.published?.value.title??state.ancestor.draft.title)
      :['pubDateUnset','gridStatusUnavailable'].includes(state.label)?t(state.label):'';
    const at=scheduled?formatJstSeconds(node.publicSince):'';
    const timing=scheduled?(first?word('初回予約','First publication'):word('次稿予約','Next edition'))+' '+at+' JST':'';
    const readState:'readable'|'restricted'|undefined=state.label==='gridStatusUnavailable'?undefined:visible?'readable':'restricted';
    return {ownState,readState,own,value,visible,live:!!node.published&&node.isPublic&&!first,reason,timing,
      name:readerColumn.value+' '+value+' '+t(state.label)};
  }
  const publicationRows=computed(()=>new Map([...byId.value].map(([id,node])=>[id,labels(node)])));
  function publication(node:T){return publicationRows.value.get(node.id)??labels(node);}
  return {publication,ownColumn,readerColumn};
}
