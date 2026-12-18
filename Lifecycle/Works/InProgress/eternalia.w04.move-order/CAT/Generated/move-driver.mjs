import assert from 'node:assert/strict';
import {createNode,newLibrary,publishNode,moveTip,toReader} from '../../../../../../packages/contracts/dist/index.js';
const now=1800000000000;
const id=n=>`10000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const add=(db,n,kind,parent)=>createNode(db,{id:id(n),kind,parentId:parent==null?null:id(parent),now,content:{title:`${kind} ${n}`,body:'',details:{}}});
const get=(db,n)=>db.nodes.find(x=>x.id===id(n));
export function createDriver(){
 let db;
 return {
 async prepare(pre){
   db=add(newLibrary(),1,'series',null); db=add(add(db,2,'category',1),3,'category',1);
   db=add(add(db,4,'tip',2),5,'tip',3);
   get(db,4).order=pre['状態.公開順序']; get(db,5).order=pre['状態.移動先最大'];
   for(const n of [1,2,3,4,5]) db=publishNode(db,id(n),get(db,n).revision,now);
   get(db,4).order=pre['状態.下書き順序'];
 },
 async observeState(){
   const siblingMax=Math.max(...db.nodes.filter(n=>n.id!==id(4)&&n.kind==='tip'&&n.deletedAt==null&&(n.parentId===id(3)||n.published?.parentId===id(3))).flatMap(n=>[...(n.parentId===id(3)?[n.order]:[]),...(n.published?.parentId===id(3)?[n.published.order??n.order]:[])]));
   const state={'状態.下書き順序':get(db,4).order,'状態.公開順序':toReader(db,id(4),now+2).order,'状態.移動先最大':siblingMax};
   console.log(JSON.stringify(state)); return state;
 },
 async trigger(name){
   assert.equal(name,'設定所属移動'); const previous=db;const copy=structuredClone(db);
   db=moveTip(db,id(4),get(db,4).revision,id(3),now+1);
   assert.equal(get(db,4).parentId,id(3)); assert.equal(toReader(db,id(4),now+2).parentId,id(2));
   assert.deepEqual(get(db,4).published,get(copy,4).published); assert.deepEqual(get(db,4).draft,get(copy,4).draft);
   assert.deepEqual(db.nodes.filter(n=>n.id!==id(4)),copy.nodes.filter(n=>n.id!==id(4)));
   assert.deepEqual(previous,copy);return {'出力.成功':true};
 }
 };
}
