/** LG-05: direct domain creation cannot bypass the language's POS master. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { newLibrary, createNode, editNode, publishNode, toReader, parseWordMeanings } from '../dist/index.js';

const now = Date.UTC(2026,10,16);
const noun = randomUUID(), verb = randomUUID();
const details = (meanings) => ({ meanings: JSON.stringify(meanings.map(([partOfSpeechId, definition]) => ({
  id: randomUUID(), partOfSpeechId, definition, etymologies: [],
}))) });
const create = (db, kind, parentId, title, fields={}) => {
  const id=randomUUID();return {id,db:createNode(db,{id,kind,parentId,content:{title,body:'',details:fields},now})};
};
const setup = () => {
  let db=newLibrary();
  const series=create(db,'series',null,'系列');db=series.db;
  const language=create(db,'language',series.id,'登録済み言語',{
    wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}]),
  });db=language.db;
  const other=create(db,'language',series.id,'別言語',{
    wordClasses:JSON.stringify([{id:verb,name:'動詞',description:''}]),
  });db=other.db;
  const empty=create(db,'language',series.id,'品詞未設定言語');db=empty.db;
  return {db,series:series.id,language:language.id,other:other.id,empty:empty.id};
};
function failedCreate(db,parentId,partOfSpeech) {
  const before=structuredClone(db);
  assert.throws(() => create(db,'word',parentId,'新規不正語', details([[partOfSpeech,'定義']])),
    err => err?.code==='bad-request' && /品詞/.test(err?.message??''));
  assert.deepEqual(db,before,'rejected creation must not mutate revisions, drafts or published snapshots');
}

test('LG-05: registered POS is accepted for new words; multiple meanings can share the class', () => {
  let {db,language}=setup();
  const made=create(db,'word',language,'正しい語', details([[noun,'第一義'],[noun,'第二義']]));
  assert.equal(made.db.nodes.filter(x=>x.kind==='word').length,1);
  assert.equal(JSON.parse(made.db.nodes.find(x=>x.id===made.id).draft.details.meanings).length,2);
});

test('LG-05: nonregistered or cross-language-only POS cannot create words',()=>{
  const {db,language,other,empty}=setup();
  failedCreate(db,language,verb);
  failedCreate(db,empty,noun);
  failedCreate(db,other,noun);
  failedCreate(db,language,randomUUID());
});

test('LG-05: any unknown class in a multi-meaning create rejects the whole request',()=>{
  const {db,language}=setup();
  assert.throws(()=>create(db,'word',language,'混在',details([[noun,'正規'],[verb,'不正']])),
    err=>err?.code==='bad-request' && /品詞/.test(err?.message??''));
  assert.equal(db.nodes.filter(x=>x.kind==='word').length,0);
});

test('LG-05/11: missing, null and blank POS are rejected; no new minimum number of meanings is introduced',()=>{
  let {db,language,empty}=setup();
  const bare=create(db,'word',empty,'意味未登録の語');db=bare.db;
  for(const absent of [undefined,null,'']) {
    failedCreate(db,language,absent);
    failedCreate(db,empty,absent);
  }
  const before=structuredClone(db);
  assert.throws(()=>create(db,'word',language,'混在',details([[noun,'正規'],['','不正']])),
    err=>err?.code==='bad-request' && /品詞/.test(err?.message??''));
  assert.deepEqual(db,before);
});

test('LG-05/11: saving invalid meanings is atomic and preserves the existing public snapshot',()=>{
  let {db,series,language}=setup();
  const word=create(db,'word',language,'公開語',details([[noun,'公開された意味']]));db=word.db;
  for(const id of [series,language,word.id]) db=publishNode(db,id,1,now);
  const before=structuredClone(db);
  for(const absent of [undefined,null,'',verb,randomUUID()]) {
    assert.throws(()=>editNode(db,word.id,1,{title:'編集語',body:'',details:details([[noun,'正規'],[absent,'不正']])},now+1),
      err=>err?.code==='bad-request' && /品詞/.test(err?.message??''));
    assert.deepEqual(db,before);
  }
  const changed=editNode(db,word.id,1,{title:'編集語',body:'',details:details([[noun,'新しい意味']])},now+1);
  assert.equal(toReader(changed,word.id,now+2).content.title,'公開語');
  const published=publishNode(changed,word.id,2,now+3);
  assert.equal(toReader(published,word.id,now+4).content.title,'編集語');
});

test('LG-05/11: legacy invalid meanings remain readable but cannot become a new public snapshot',()=>{
  let {db,series,language}=setup();
  const word=create(db,'word',language,'旧公開語',details([[noun,'旧意味']]));db=word.db;
  for(const id of [series,language,word.id]) db=publishNode(db,id,1,now);
  const item=db.nodes.find(n=>n.id===word.id);
  const legacy=details([['','旧未分類意味']]).meanings;
  item.draft.details.meanings=legacy;
  item.published.value.details.meanings=legacy;
  const before=structuredClone(db);
  assert.equal(parseWordMeanings(legacy)[0].partOfSpeechId,'');
  assert.equal(JSON.parse(toReader(db,word.id,now+1).content.details.meanings)[0].definition,'旧未分類意味');
  assert.throws(()=>publishNode(db,word.id,1,now+2),err=>err?.code==='bad-request' && /品詞/.test(err?.message??''));
  assert.deepEqual(db,before);
  const repaired=editNode(db,word.id,1,{title:'修復語',body:'',details:details([[noun,'修復']])},now+3);
  assert.equal(toReader(repaired,word.id,now+4).content.title,'旧公開語');
  assert.equal(toReader(publishNode(repaired,word.id,2,now+5),word.id,now+6).content.title,'修復語');
});

test('LG-05: rejected duplicate POS input cannot touch existing reader publication',()=>{
  let {db,series,language}=setup();
  const word=create(db,'word',language,'公開語',details([[noun,'公開された意味']]));db=word.db;
  for(const id of [series,language,word.id]){
    const item=db.nodes.find(n=>n.id===id);
    db=publishNode(db,id,item.revision,now);
  }
  const original=toReader(db,word.id,now+1);
  failedCreate(db,language,verb);
  assert.deepEqual(toReader(db,word.id,now+1),original);
});
