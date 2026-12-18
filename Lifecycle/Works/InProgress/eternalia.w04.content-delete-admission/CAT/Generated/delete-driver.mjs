import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {newLibrary,createNode,publishNode,setVisibility,softDeleteNode,managedList,toReader} from '../../../../../../packages/contracts/dist/index.js';
const now=1800000000000;
const uuid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
function fixture(){
  let db=newLibrary(),n=0;let audit=true;
  const find=id=>db.nodes.find(x=>x.id===id);
  const add=(kind,parentId,details={})=>{const id=uuid(++n);db=createNode(db,{id,kind,parentId,now,content:{title:`item${n}`,body:'audit body',details}});return id;};
  const publish=id=>{db=publishNode(db,id,find(id).revision,now);};
  const hide=id=>{db=setVisibility(db,id,find(id).revision,false,null,now);};
  function remove(id,revision=find(id).revision){
    const before=structuredClone(db),old=find(id);let result;
    try{result=softDeleteNode(db,id,revision,now+1);}catch(e){
      assert.ok(['bad-request','conflict'].includes(e.code),JSON.stringify(e));assert.deepEqual(db,before);return {removed:false,code:e.code};
    }
    assert.deepEqual(db,before);db=result;
    const deleted=find(id);audit&&=deleted.deletedAt===now+1&&deleted.revision===old.revision+1&&isDeepStrictEqual(deleted.draft,old.draft)&&isDeepStrictEqual(deleted.published,old.published)&&isDeepStrictEqual(db.nodes.filter(x=>x.id!==id),before.nodes.filter(x=>x.id!==id))&&!managedList(db).some(x=>x.id===id)&&toReader(db,id,now+2)===null;
    return {removed:true};
  }
  return {find,add,publish,hide,remove,get db(){return db;},get audit(){return audit;},reserve(id){db=setVisibility(db,id,find(id).revision,true,now+50000,now);}};
}
export function createDriver(){return {async prepare(){},async observeState(){return {};},async trigger(name){
  assert.equal(name,'削除条件検証');
  const f=fixture();const s=f.add('series',null),lang=f.add('language',s,{wordClasses:JSON.stringify([{id:uuid(99),name:'名詞',description:''}])}),word=f.add('word',lang);f.publish(s);f.publish(lang);
  const unpublished=f.remove(word).removed;
  const category=f.add('category',s),child=f.add('tip',category);for(const id of [category,child]){f.publish(id);f.hide(id);}
  const liveChild=!f.remove(category).removed;
  const privateChild=f.remove(child).removed,deletedChild=f.remove(category).removed;
  const target=f.add('word',lang),ref=f.add('word',lang,{meanings:JSON.stringify([{id:uuid(100),partOfSpeechId:uuid(99),definition:'word',etymologies:[{id:uuid(101),languageId:lang,wordId:target,note:'origin'}]}])});
  for(const id of [target,ref]){f.publish(id);f.hide(id);}
  const liveRef=!f.remove(target).removed;
  const sourceRemoved=f.remove(ref).removed,deletedRef=f.remove(target).removed;
  const c=f.add('category',s),tip=f.add('tip',c),tipRef=f.add('tip',c,{relatedTipIds:JSON.stringify([tip])});
  for(const id of [c,tip,tipRef]){f.publish(id);f.hide(id);}
  const liveTip=!f.remove(tip).removed;const removedTipRef=f.remove(tipRef).removed;const deletedTip=f.remove(tip).removed;
  const active=f.add('category',s),reserved=f.add('category',s);f.publish(active);f.publish(reserved);f.reserve(reserved);
  const blockedPublic=!f.remove(active).removed,blockedReserved=!f.remove(reserved).removed;f.hide(s);const blockedAncestor=!f.remove(active).removed;
  const stale=f.remove(active,0).code==='conflict';
  const result={'出力.未公開削除':unpublished,'出力.自身非公開削除':privateChild,'出力.削除済子許容':deletedChild,'出力.削除済参照許容':sourceRemoved&&deletedRef&&removedTipRef&&deletedTip,'出力.有効依存拒否':liveChild&&liveRef&&liveTip,'出力.公開予約祖先遮断拒否':blockedPublic&&blockedReserved&&blockedAncestor,'出力.監査保持':f.audit,'出力.競合拒否':stale};console.log(JSON.stringify(result));return result;
}};}
