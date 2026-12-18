import test from 'node:test';
import assert from 'node:assert/strict';
import {createNode,editNode,publishNode,newLibrary} from '../dist/index.js';
import {capacityFixture,createDriver} from '../../../Lifecycle/Works/InProgress/eternalia.w04.structured-capacity/CAT/Generated/capacity-driver.mjs';
const now=1800000000000;
const badRequest=e=>e?.code==='bad-request';
function create(f, content=f.content){return createNode(f.db,{id:f.id,kind:f.kind,parentId:f.db.nodes[f.parent-1].id,content,now})}
for(const key of ['characters','wordClasses','meanings','presets']){
  test(`A-BE04 ${key}: large structured values survive creation and editing`,async()=>{
    assert.deepEqual(await createDriver().trigger('最大入力登録',{'入力.種類':key}),{'出力.作成保持':true,'出力.編集保持':true});
  });
  test(`A-BE04 ${key}: long values survive and malformed records fail atomically`,()=>{
    const f=capacityFixture(key);
    let created=create(f);
    if(f.kind==='word'){
      const language=f.db.nodes[f.parent-1];
      created=publishNode(created,language.id,language.revision,now);
    }
    const before=publishNode(created,f.id,1,now);const snapshot=structuredClone(before);
    const count=[...f.entries,structuredClone(f.entries[0])];
    const long=structuredClone(f.entries);
    const field={characters:'glyph',wordClasses:'description',meanings:'definition',presets:'body'}[key];long[0][field]+='文';
    const extended = {...f.content,details:{[key]:JSON.stringify(long)}};
    const after = editNode(before,f.id,2,extended,now+1);
    assert.deepEqual(after.nodes.find(n=>n.id===f.id).draft.details,extended.details);
    if(key==='presets') assert.doesNotThrow(()=>create(f,{...f.content,details:{presets:JSON.stringify(count)}}));
    for(const raw of ['[invalid JSON',key==='presets'?'[null]':JSON.stringify(count)]){
      const content={...f.content,details:{[key]:raw}};
      assert.throws(()=>create(f,content),badRequest);
      assert.throws(()=>editNode(before,f.id,2,content,now+1),badRequest);
      assert.deepEqual(before,snapshot);
    }
    if(key==='meanings'){
      const over=structuredClone(f.entries);over[0].etymologies.push({...over[0].etymologies[0],id:'30000000-0000-4000-8000-000000009999'});
      const note=structuredClone(f.entries);note[0].etymologies[0].note+='文';
      for(const entries of [over,note])assert.doesNotThrow(()=>create(f,{...f.content,details:{meanings:JSON.stringify(entries)}}));
    }
    if(key==='characters'){
      const unknown=structuredClone(f.entries);unknown[0].nextIds[0]='30000000-0000-4000-8000-000000009999';
      assert.throws(()=>create(f,{...f.content,details:{characters:JSON.stringify(unknown)}}),badRequest);
    }
  });
}
test('A-BE04 long ordinary details are preserved and wrong-kind fields are refused at any size',()=>{
  const content={title:'series',body:'',details:{description:'文'.repeat(10000)}};
  const id='30000000-0000-4000-8000-000000000001';
  const db=createNode(newLibrary(),{id,kind:'series',content:{...content,details:{}},now});
  const language=usagePeriod=>createNode(db,{id:'30000000-0000-4000-8000-000000000002',parentId:id,kind:'language',
    content:{...content,details:{usagePeriod}},now});
  assert.equal(language(content.details.description).nodes[1].draft.details.usagePeriod.length,10000);
  assert.equal(language('文'.repeat(10001)).nodes[1].draft.details.usagePeriod.length,10001);
  assert.throws(()=>createNode(newLibrary(),{id,kind:'series',content,now}),badRequest);
  for(const key of ['description','characters','wordClasses','meanings','presets']){
    assert.throws(()=>createNode(newLibrary(),{id,kind:'series',content:{...content,details:{[key]:'文'.repeat(10001)}},now}),badRequest);
  }
});

test('D05: editing another field keeps unrecognised legacy data, including nested preset metadata',()=>{
  const f=capacityFixture('presets');
  const db=create(f);
  const node=db.nodes.find(n=>n.id===f.id);
  node.draft.details.untouched='legacy';
  node.draft.details.presets=JSON.stringify([{title:'name',extra:'keep'}]);
  const change=details=>editNode(db,f.id,node.revision,{title:'new',body:'',details},now+1);
  const updated=change({presets:node.draft.details.presets}).nodes.find(n=>n.id===f.id);
  assert.deepEqual(updated.draft.details,node.draft.details);
  assert.equal(updated.draft.title,'new');
  assert.throws(()=>change({...node.draft.details,untouched:'changed'}),badRequest);
  assert.throws(()=>change({presets:'[]'}),badRequest);
  assert.throws(()=>change({}),badRequest);
});
