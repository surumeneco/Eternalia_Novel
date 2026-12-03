import assert from 'node:assert/strict';
import { createNode, editNode, newLibrary, publishNode } from '../../../../../../packages/contracts/dist/index.js';
const now=1800000000000;
const id=n=>`30000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const add=(db,n,kind,parent,content)=>createNode(db,{id:id(n),kind,parentId:parent==null?null:id(parent),now,content});
const get=(db,n)=>db.nodes.find(x=>x.id===id(n));
const content=(title,details={})=>({title,body:'',details});
export function capacityFixture(key){
  let db=add(newLibrary(),1,'series',null,content('Series'));
  const pos=id(50);
  db=add(db,2,'language',1,content('Language',{wordClasses:JSON.stringify([{id:pos,name:'名詞',description:''}])}));
  db=add(db,3,'word',2,content('source'));
  const chars=Array.from({length:120},(_,i)=>id(100+i));
  const long=(n)=>'文'.repeat(n);
  const values={
    characters:()=>chars.map((c,i)=>({id:c,glyph:String(i).padStart(3,'0')+long(37),pronunciation:long(100),canStart:true,canEnd:true,nextIds:chars})),
    wordClasses:()=>Array.from({length:50},(_,i)=>({id:id(100+i),name:String(i).padStart(2,'0')+long(78),description:long(2000)})),
    meanings:()=>Array.from({length:30},(_,i)=>({id:id(100+i),partOfSpeechId:pos,definition:long(2000),etymologies:Array.from({length:12},(_,j)=>({id:id(1000+i*12+j),languageId:id(2),wordId:id(3),note:long(1000)}))})),
    presets:()=>Array.from({length:30},()=>({title:long(150),body:long(10000)})),
  };
  const kind=key==='presets'?'category':key==='meanings'?'word':'language';
  const parent=kind==='word'?2:1;
  const entries=values[key](); const raw=JSON.stringify(entries);assert.ok(raw.length>10000);
  return {db,kind,parent,entries,raw,content:content('target',{[key]:raw}),id:id(4),key};
}
function observed(label,fn){try{return fn()}catch(e){if(e?.code!=='bad-request')throw e;console.log(label,e.code,e.message);return false}}
export function createDriver(){return {async prepare(){},async observeState(){return {}},async trigger(name,input){
  assert.equal(name,'最大入力登録');const key=input['入力.種類'];const f=capacityFixture(key);
  const created=observed('create',()=>get(add(f.db,4,f.kind,f.parent,f.content),4).draft.details[key]===f.raw);
  let before=add(f.db,4,f.kind,f.parent,content('target'));
  before=publishNode(before,id(4),get(before,4).revision,now);
  const snapshot=structuredClone(get(before,4).published);
  const edited=observed('edit',()=>{const after=editNode(before,id(4),get(before,4).revision,f.content,now+1);return get(after,4).draft.details[key]===f.raw && JSON.stringify(get(after,4).published)===JSON.stringify(snapshot)});
  console.log(key,f.raw.length,created,edited);
  return {'出力.作成保持':created,'出力.編集保持':edited};
}}}
