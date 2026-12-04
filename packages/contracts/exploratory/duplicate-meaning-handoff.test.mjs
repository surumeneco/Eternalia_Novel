import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendDuplicateWordMeaning } from '../dist/index.js';
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const meaning=(n,pos)=>({id:uid(n),partOfSpeechId:uid(pos),definition:`  definition ${n}  `,etymologies:[{id:uid(n+1000),languageId:uid(900),wordId:uid(901),note:` origin ${n} `},{id:uid(n+2000),note:'standalone origin'}]});
const read=(raw,incoming)=>JSON.parse(appendDuplicateWordMeaning(raw,incoming));
test('LG-08: preserve complete existing and incoming records, noncontiguous POS and unmatched order',()=>{
  const existing=[meaning(1,100),meaning(2,101),meaning(3,100),meaning(4,103)];
  const incoming=[meaning(31,101),meaning(32,102),meaning(33,100),meaning(34,104),meaning(35,101),meaning(36,103),meaning(37,100),meaning(38,102)];
  const raw=JSON.stringify(existing), copy=structuredClone(incoming);
  assert.deepEqual(read(raw,incoming),[existing[0],existing[1],incoming[0],incoming[4],existing[2],incoming[2],incoming[6],existing[3],incoming[5],incoming[1],incoming[3],incoming[7]]);
  assert.deepEqual(incoming,copy);
  assert.equal(raw,JSON.stringify(existing));
});
test('LG-08: each legal count pair, including exact capacity and no-op, preserves the complete ordered record set',()=>{
  for(let a=0;a<=30;a++)for(let b=0;b<=30;b++){
    const existing=Array.from({length:a},(_,i)=>meaning(i+1,100+i%3));
    const incoming=Array.from({length:b},(_,i)=>meaning(i+31,100+i%5));
    const raw=JSON.stringify(existing),before=JSON.stringify(incoming);
    if(a+b>30)assert.throws(()=>read(raw,incoming),e=>e.code==='bad-request'&&e.message.includes('30'));
    else {
      const merged=read(raw,incoming),existingIds=new Set(existing.map(e=>e.id));
      assert.equal(merged.length,a+b);
      assert.deepEqual(merged.filter(e=>existingIds.has(e.id)),existing);
      assert.deepEqual(merged.filter(e=>!existingIds.has(e.id)).sort((x,y)=>x.id.localeCompare(y.id)),incoming);
      for(const id of new Set(incoming.map(e=>e.partOfSpeechId))){
        const group=incoming.filter(e=>e.partOfSpeechId===id);
        assert.deepEqual(merged.filter(e=>!existingIds.has(e.id)&&e.partOfSpeechId===id),group);
        const last=existing.findLast(e=>e.partOfSpeechId===id);
        if(last)assert.deepEqual(merged.slice(merged.indexOf(merged.find(e=>e.id===last.id))+1,merged.indexOf(merged.find(e=>e.id===last.id))+1+group.length),group);
        else assert.ok(merged.indexOf(merged.find(e=>e.id===group[0].id))>merged.findLastIndex(e=>existingIds.has(e.id)));
      }
      const unmatched=incoming.filter(e=>!existing.some(x=>x.partOfSpeechId===e.partOfSpeechId));
      if(unmatched.length)assert.deepEqual(merged.slice(-unmatched.length),unmatched);
    }
    assert.equal(JSON.stringify(incoming),before);
  }
});
test('LG-08: invalid or colliding input IDs never produce a partial result',()=>{
  const existing=[meaning(1,100)],incoming=[meaning(31,100),meaning(1,101)];
  const raw=JSON.stringify(existing),before=JSON.stringify(incoming);
  assert.throws(()=>read(raw,incoming),e=>e.code==='bad-request');
  assert.throws(()=>read(raw,[meaning(31,100),{...meaning(32,101),etymologies:[{id:'invalid',note:'x'}]}]),e=>e.code==='bad-request');
  assert.equal(JSON.stringify(incoming),before);
});
