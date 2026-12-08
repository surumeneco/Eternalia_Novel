import test from 'node:test';
import assert from 'node:assert/strict';
import {createNode, editNode, publishNode, setVisibility, reorderSiblings, managedList, toReader, newLibrary} from '../dist/index.js';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const content=title=>({title,body:'本文',details:{}});
const time=Date.UTC(2026,11,6);
function fixture(){
  let db=newLibrary();
  for(const [n,kind,parent] of [[1,'series',null],[2,'volume',1],[3,'part',2],[4,'chapter',3],[5,'chapter',3]]){
    db=createNode(db,{id:id(n),kind,parentId:parent===null?null:id(parent),content:content(kind),now:time});
    if(n!==5)db=publishNode(db,id(n),1,time+1000);
  }
  return db;
}
const chapter=db=>managedList(db).find(n=>n.id===id(4));
test('A07: creation, save, visibility, reorder and republish have independent timestamps',()=>{
  let db=fixture();
  assert.equal(chapter(db).draftUpdatedAt,time);
  assert.equal(chapter(db).published.publishedAt,time+1000);
  db=editNode(db,id(4),1,content('第二稿'),time+2000);
  assert.equal(chapter(db).draftUpdatedAt,time+2000);
  assert.equal(chapter(db).published.publishedAt,time+1000);
  assert.equal(toReader(db,id(4),time+3000).content.title,'chapter');
  assert.equal(Object.hasOwn(toReader(db,id(4),time+3000),'draftUpdatedAt'),false);
  db=setVisibility(db,id(4),2,false,null,time+3000);
  assert.equal(chapter(db).updatedAt,time+3000);
  assert.equal(chapter(db).draftUpdatedAt,time+2000);
  assert.equal(chapter(db).published.publishedAt,time+1000);
  db=reorderSiblings(db,{kind:'chapter',parentId:id(3),orderedIds:[id(5),id(4)],expectedRevisions:{[id(4)]:3,[id(5)]:1}},time+4000);
  assert.equal(chapter(db).updatedAt,time+4000);
  assert.equal(chapter(db).draftUpdatedAt,time+2000);
  assert.equal(chapter(db).published.publishedAt,time+1000);
  db=publishNode(db,id(4),4,time+5000);
  assert.equal(chapter(db).draftUpdatedAt,time+2000);
  assert.equal(chapter(db).published.publishedAt,time+5000);
  assert.equal(toReader(db,id(4),time+6000).content.title,'第二稿');
  assert.throws(()=>editNode(db,id(4),1,content('競合'),time+7000),e=>e.code==='conflict');
  assert.equal(chapter(db).draftUpdatedAt,time+2000);
});
test('A07: legacy draft time is unknown until next successful save',()=>{
  let db=fixture();
  delete db.nodes.find(n=>n.id===id(4)).draftUpdatedAt;
  assert.equal(chapter(db).draftUpdatedAt,null);
  db=publishNode(db,id(4),1,time+2000);
  assert.equal(chapter(db).draftUpdatedAt,null);
  db=editNode(db,id(4),1,content('保存'),time+3000);
  assert.equal(chapter(db).draftUpdatedAt,time+3000);
  assert.equal(chapter(db).published.publishedAt,time+2000);
});

test('CM-14: creation time is independent of all subsequent writes and public projection',()=>{
  let db=fixture();
  assert.equal(chapter(db).createdAt,time);
  db=editNode(db,id(4),1,content('修正'),time+2000);
  db=setVisibility(db,id(4),2,false,null,time+3000);
  db=reorderSiblings(db,{kind:'chapter',parentId:id(3),orderedIds:[id(5),id(4)],expectedRevisions:{[id(4)]:3,[id(5)]:1}},time+4000);
  db=publishNode(db,id(4),4,time+5000);
  assert.equal(chapter(db).createdAt,time);
  assert.equal(Object.hasOwn(toReader(db,id(4),time+6000),'createdAt'),false);
});
test('CM-14: legacy unknown creation time remains unknown after save and publish',()=>{
  let db=fixture();
  delete db.nodes.find(n=>n.id===id(4)).createdAt;
  assert.equal(chapter(db).createdAt,null);
  db=editNode(db,id(4),1,content('保存'),time+3000);
  db=publishNode(db,id(4),2,time+4000);
  assert.equal(chapter(db).createdAt,null);
});
test('CM-14: preset-generated sections record the same creation time as their tip',()=>{
  let db=fixture();
  db=createNode(db,{id:id(6),kind:'category',parentId:id(1),content:{title:'カテゴリ',body:'',details:{presets:JSON.stringify([{title:'項目',body:'本文'}])}},now:time});
  db=createNode(db,{id:'a1000000-0000-4000-8000-000000000001',kind:'tip',parentId:id(6),content:content('設定'),now:time+10000});
  const section=managedList(db).find(n=>n.kind==='tipSection');
  assert.ok(section);assert.equal(section.createdAt,time+10000);
});
