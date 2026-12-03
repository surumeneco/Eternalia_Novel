import test from 'node:test';
import assert from 'node:assert/strict';
import {createNode,editNode,publishNode,newLibrary} from '../dist/index.js';
import {capacityFixture,createDriver} from '../../../Lifecycle/Works/InProgress/eternalia.w04.structured-capacity/CAT/Generated/capacity-driver.mjs';
const now=1800000000000;
const badRequest=e=>e?.code==='bad-request';
function create(f, content=f.content){return createNode(f.db,{id:f.id,kind:f.kind,parentId:f.db.nodes[f.parent-1].id,content,now})}
for(const key of ['characters','wordClasses','meanings','presets']){
  test(`A-BE04 ${key}: maximum legal structured values survive creation and editing`,async()=>{
    assert.deepEqual(await createDriver().trigger('最大入力登録',{'入力.種類':key}),{'出力.作成保持':true,'出力.編集保持':true});
  });
  test(`A-BE04 ${key}: excessive counts, malformed JSON, and excessive element lengths fail atomically`,()=>{
    const f=capacityFixture(key);const created=create(f);const before=publishNode(created,f.id,1,now);const snapshot=structuredClone(before);
    const count=[...f.entries,structuredClone(f.entries[0])];
    const long=structuredClone(f.entries);
    const field={characters:'glyph',wordClasses:'description',meanings:'definition',presets:'body'}[key];long[0][field]+='文';
    for(const raw of [JSON.stringify(count),JSON.stringify(long),'[invalid JSON']){
      const content={...f.content,details:{[key]:raw}};
      assert.throws(()=>create(f,content),badRequest);
      assert.throws(()=>editNode(before,f.id,1,content,now+1),badRequest);
      assert.deepEqual(before,snapshot);
    }
    if(key==='meanings'){
      const over=structuredClone(f.entries);over[0].etymologies.push({...over[0].etymologies[0],id:'30000000-0000-4000-8000-000000009999'});
      const note=structuredClone(f.entries);note[0].etymologies[0].note+='文';
      for(const entries of [over,note])assert.throws(()=>create(f,{...f.content,details:{meanings:JSON.stringify(entries)}}),badRequest);
    }
    if(key==='characters'){
      const unknown=structuredClone(f.entries);unknown[0].nextIds[0]='30000000-0000-4000-8000-000000009999';
      assert.throws(()=>create(f,{...f.content,details:{characters:JSON.stringify(unknown)}}),badRequest);
    }
  });
}
test('A-BE04 ordinary and wrong-kind detail limits remain unchanged',()=>{
  const content={title:'series',body:'',details:{description:'文'.repeat(10000)}};
  const id='30000000-0000-4000-8000-000000000001';
  assert.equal(createNode(newLibrary(),{id,kind:'series',content,now}).nodes[0].draft.details.description.length,10000);
  for(const key of ['description','characters','wordClasses','meanings','presets']){
    assert.throws(()=>createNode(newLibrary(),{id,kind:'series',content:{...content,details:{[key]:'文'.repeat(10001)}},now}),badRequest);
  }
});
