import {test} from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createNode, editNode, newLibrary, parseLanguageCharacters, parseLanguageWordClasses,
  parsePresets, parseTipRelationIds, validateChapterPages, publicTree, publicSeries, toReader, publishNode,
  setVisibility } from '../dist/index.js';
const symbol = glyph => ({id:randomUUID(), glyph, canStart:true, canEnd:true, nextIds:[]});
const pos = name => ({id:randomUUID(), name});
for (const [label,entry,parse] of [['glyph',symbol,parseLanguageCharacters],['part of speech',pos,parseLanguageWordClasses]]) {
  test('D08: reject duplicate '+label+' within a language, independent of stable IDs',()=>{
    const a=entry('あ'), b=entry(' あ ');
    assert.throws(()=>parse(JSON.stringify([a,b])),e=>e.code==='bad-request');
    for(const single of [a,b])assert.equal(parse(JSON.stringify([single])).length,1);
  });
}
test('R-08: valid long text, chapter boundaries, collections and custom scripts survive former caps',()=>{
  const long='文'.repeat(100001);
  const rows=Array.from({length:1001},(_,i)=>String(i));
  assert.deepEqual(validateChapterPages([long,...rows]),[long,...rows]);
  assert.equal(parsePresets(JSON.stringify(rows.map(title=>({title,body:'abc'})))).length,1001);
  assert.equal(parseTipRelationIds(JSON.stringify(rows)).length,1001);
  assert.equal(parseLanguageCharacters(JSON.stringify(rows.map(symbol))).length,1001);
  assert.equal(parseLanguageWordClasses(JSON.stringify(rows.map(pos))).length,1001);
});
const content = title => ({title,body:title,details:{}});
test('AC-54/69: A remains public until B starts, later draft C stays private across reader paths',()=>{
  const id=randomUUID();
  let db=createNode(newLibrary(),{kind:'series',id,content:content('A'),now:1});
  db=publishNode(db,id,1,2,10);
  assert.equal(toReader(db,id,9),null);
  db=editNode(db,id,2,content('B'),11);
  db=publishNode(db,id,3,12,20);
  db=editNode(db,id,4,content('C'),13);
  for(const now of [12,19,20,21]) {
    for (const row of [toReader(db,id,now),publicTree(db,id,now)[0],publicSeries(db,now)[0]]) {
      assert.equal(row?.content.title,now<20?'A':'B');
      assert.equal(row.publicSince,now<20?10:20);
      assert.ok(!JSON.stringify(row).includes('"C"'));
    }
  }
  const hidden=setVisibility(db,id,5,false,20,14);
  assert.equal(toReader(hidden,id,15),null);
  assert.equal(toReader(hidden,id,21),null);
});

test('PB-18: replacing a reservation and explicitly reordering siblings never swaps drafts into the live tree',async()=>{
  const {reorderSiblings}=await import('../dist/index.js');
  const [root,a,b]=[randomUUID(),randomUUID(),randomUUID()];
  let db=newLibrary();
  for(const id of [root,a,b]){
    db=createNode(db,{kind:id===root?'series':'volume',id,parentId:id===root?null:root,content:content(id),now:1});
    db=publishNode(db,id,1,2);
  }
  db=editNode(db,a,2,content('replaced'),3);
  db=publishNode(db,a,3,4,10);
  db=editNode(db,a,4,content('reserved'),5);
  db=publishNode(db,a,5,6,15);
  db=reorderSiblings(db,{kind:'volume',parentId:root,orderedIds:[b,a],expectedRevisions:{[a]:6,[b]:2}},7);
  for(const now of [7,10,14,15]){
    const editions=publicTree(db,root,now).filter(n=>n.kind==='volume').sort((x,y)=>x.order-y.order);
    assert.deepEqual(editions.map(n=>[n.order,n.content.title]),[[0,b],[1,now<15?a:'reserved']]);
  }
  const privateParent=setVisibility(db,root,2,false,null,8);
  for(const now of [9,15])assert.equal(toReader(privateParent,a,now),null);
});

test('D08: publication checks an old duplicate draft again',()=>{
  const id=randomUUID(),root=randomUUID();
  let db=createNode(newLibrary(),{id:root,kind:'series',content:content('series'),now:1});
  db=createNode(db,{id,kind:'language',parentId:root,content:content('language'),now:2});
  db.nodes.at(-1).draft.details.wordClasses=JSON.stringify([pos('n'),pos('n')]);
  assert.throws(()=>publishNode(db,id,1,3),e=>e.code==='bad-request');
  assert.equal(db.nodes.at(-1).published,null);
});
