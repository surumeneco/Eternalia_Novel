/** LG-05/06 and PB-10/15/18: per-meaning etymology projection, draft/public isolation. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  newLibrary, createNode, editNode, publishNode, setVisibility, toReader,
} from '../dist/index.js';

const now = Date.UTC(2026, 10, 15, 0, 0, 0);
const contents = (title, details = {}) => ({ title, body: title + ' author body', details });
const get = (db, id) => db.nodes.find(n => n.id === id);
const meaningList = (db, wordId, at) =>
  JSON.parse(toReader(db, wordId, at).content.details.meanings);

test('ETYM-PUBLIC-01/02/03: meaning-bound references keep source links and labels despite private ancestry', () => {
  let db = newLibrary();
  const nounId = randomUUID();
  const add = (kind, parentId, title, details={}) => {
    const id = randomUUID();
    db = createNode(db, { id, kind, parentId, content: contents(title, details), now });
    return id;
  };
  const series = add('series', null, 'World');
  const langA = add('language', series, 'Native Language', {wordClasses:JSON.stringify([{id:nounId,name:'名詞',description:''}])});
  const langB = add('language', series, 'Foreign Language');
  const source = add('word', langA, 'Source Word');
  const refA = add('word', langA, 'Native Reference');
  const refB = add('word', langB, 'Foreign Reference');

  for (const id of [series, langA, langB, source, refA, refB]) {
    db = publishNode(db, id, 1, now);
  }

  const [m1, m2, eB, eA, eNote] = Array.from({ length: 5 }, () => randomUUID());
  const meanings = [
    { id: m1, partOfSpeechId: nounId, definition: 'first independent meaning',
      etymologies: [{ id: eB, languageId: langB, wordId: refB, note: 'shared root' }] },
    { id: m2, partOfSpeechId: nounId, definition: 'second independent meaning',
      etymologies: [
        { id: eA, languageId: langA, wordId: refA, note: 'native root' },
        { id: eNote, note: 'independent reconstructed origin' },
      ] },
  ];
  db = editNode(db, source, 2,
    contents('Source Word', { meanings: JSON.stringify(meanings) }), now + 1);
  assert.equal(get(db, source)?.revision, 3);
  db = publishNode(db, source, 3, now + 2);
  let projected = meaningList(db, source, now + 3);
  assert.deepEqual(projected.map(m => [m.id, m.partOfSpeech, m.definition]), [
    [m1, '名詞', 'first independent meaning'],
    [m2, '名詞', 'second independent meaning'],
  ]);
  assert.deepEqual(projected.map(m => m.etymologies.map(e => e.id)), [[eB], [eA, eNote]]);
  assert.deepEqual(projected[0].etymologies[0], {
    id: eB, note: 'shared root', languageId: langB, languageTitle: 'Foreign Language',
    wordId: refB, wordTitle: 'Foreign Reference',
  });
  assert.equal(projected[1].etymologies[0].wordTitle, 'Native Reference');
  assert.deepEqual(projected[1].etymologies[1], {
    id: eNote, note: 'independent reconstructed origin',
  });

  // Author edits to source and referenced word are NOT reflected in public projections.
  db = editNode(db, refB, 2, contents('PRIVATE Foreign Name'), now + 4);
  db = editNode(db, source, 4,
    contents('PRIVATE Source Name', { meanings: JSON.stringify([
      { ...meanings[0], definition: 'PRIVATE meaning draft' }, meanings[1],
    ]) }), now + 4);
  projected = meaningList(db, source, now + 5);
  assert.equal(toReader(db, source, now + 5).content.title, 'Source Word');
  assert.equal(projected[0].definition, 'first independent meaning');
  assert.equal(projected[0].etymologies[0].wordTitle, 'Foreign Reference');
  assert.ok(!JSON.stringify(toReader(db, source, now + 5)).includes('PRIVATE'));

  // Publishing only the reference makes its published label newly visible.
  db = publishNode(db, refB, 3, now + 6);
  projected = meaningList(db, source, now + 7);
  assert.equal(projected[0].etymologies[0].wordTitle, 'PRIVATE Foreign Name');
  assert.equal(projected[0].definition, 'first independent meaning',
    'reference publication cannot update unpublished source meaning');

  // Hiding the referenced word preserves the source link and source-published spelling.
  db = setVisibility(db, refB, 4, false, null, now + 7);
  assert.deepEqual(meaningList(db, source, now + 7)[0].etymologies[0], {
    id: eB, note: 'shared root', languageId: langB, languageTitle: 'Foreign Language',
    wordId: refB, wordTitle: 'Foreign Reference',
  });
  db = setVisibility(db, refB, 5, true, null, now + 7);
  assert.equal(meaningList(db, source, now + 7)[0].etymologies[0].wordId, refB);

  // Hidden ancestor cannot erase the source-published relation or grant read permission.
  db = setVisibility(db, langB, 2, false, null, now + 8);
  assert.equal(toReader(db, refB, now + 9), null);
  projected = meaningList(db, source, now + 9);
  assert.deepEqual(projected[0].etymologies[0], {
    id: eB, note: 'shared root', wordId: refB, wordTitle: 'Foreign Reference',
  });
  assert.equal(projected[1].etymologies[0].wordTitle, 'Native Reference');
  assert.deepEqual(projected[1].etymologies[1], {
    id: eNote, note: 'independent reconstructed origin',
  });
  assert.equal(projected[0].etymologies[0].wordId,refB);
  assert.ok(!JSON.stringify(projected).includes(langB));
  assert.ok(!JSON.stringify(projected).includes('Foreign Language'));
  assert.ok(!JSON.stringify(projected).includes('PRIVATE Foreign Name'));

  // Restoring and re-scheduling the reference language affects only that origin.
  db = setVisibility(db, langB, 3, true, null, now + 10);
  assert.equal(meaningList(db, source, now + 11)[0].etymologies[0].wordId, refB);
  const future = now + 60_000;
  db = setVisibility(db, langB, 4, true, future, now + 12);
  assert.equal(meaningList(db, source, future - 1)[0].etymologies[0].wordId, refB);
  assert.equal(meaningList(db, source, future - 1)[0].etymologies[0].wordTitle,'Foreign Reference');
  assert.equal(toReader(db,refB,future-1),null);
  assert.equal(meaningList(db, source, future)[0].etymologies[0].wordId, refB);
  assert.equal(meaningList(db, source, future)[1].etymologies[0].wordId, refA);
});


test('G14: source publication retains the saved spelling, not later private target changes; missing and legacy references preserve links', () => {
  let db = newLibrary();
  const noun = randomUUID();
  const add = (kind,parentId,title,details={}) => {
    const id=randomUUID();db=createNode(db,{id,kind,parentId,content:contents(title,details),now});return id;
  };
  const series=add('series',null,'series');
  const own=add('language',series,'own',{wordClasses:JSON.stringify([{id:noun,name:'noun',description:''}])});
  const foreign=add('language',series,'foreign');
  const ref=add('word',foreign,'al');
  const ref2=add('word',foreign,'era');
  const m1=randomUUID(),m2=randomUUID(),e1=randomUUID(),e2=randomUUID(),e3=randomUUID();
  const raw=JSON.stringify([{id:m1,partOfSpeechId:noun,definition:'one',etymologies:[{id:e1,languageId:foreign,wordId:ref,note:'空'},{id:e2,languageId:foreign,wordId:ref2,note:'流れ'}]},{id:m2,partOfSpeechId:noun,definition:'two',etymologies:[{id:e3,note:'independent'}]}]);
  const forged=JSON.parse(raw);
  forged[0].etymologies[0].sourceSpelling='forged';
  assert.throws(()=>add('word',own,'source',{meanings:JSON.stringify(forged)}),e=>e.code==='bad-request');
  const source=add('word',own,'source',{meanings:raw});
  assert.equal(get(db,source).draft.details.meanings,raw);
  assert.equal(get(db,source).draft.etymologySpellings[`${m1}/${e1}`],'al');
  db=editNode(db,ref,1,contents('PRIVATE renamed after source save'),now+1);
  for(const id of [series,own,foreign,ref2,source])db=publishNode(db,id,1,now+2);
  const result=meaningList(db,source,now+3);
  assert.deepEqual(result.map(m=>[m.id,m.etymologies.map(e=>e.id)]),[[m1,[e1,e2]],[m2,[e3]]]);
  assert.deepEqual(result[0].etymologies.map(e=>[e.wordId,e.wordTitle,e.note]),[[ref,'al','空'],[ref2,'era','流れ']]);
  assert.equal(toReader(db,ref,now+3),null);
  assert.ok(!JSON.stringify(toReader(db,source,now+3)).includes('PRIVATE'));
  assert.ok(!JSON.stringify(result).includes('sourceSpelling'));
  const sourceBefore=structuredClone(get(db,source).published);
  db=publishNode(db,ref,2,now+4);
  assert.equal(meaningList(db,source,now+5)[0].etymologies[0].wordTitle,'PRIVATE renamed after source save');
  assert.deepEqual(get(db,source).published,sourceBefore);
  db=setVisibility(db,ref,3,false,null,now+6);
  assert.equal(meaningList(db,source,now+7)[0].etymologies[0].wordTitle,'al');
  db={nodes:db.nodes.filter(n=>n.id!==ref)};
  assert.equal(meaningList(db,source,now+7)[0].etymologies[0].wordId,ref);
  assert.equal(meaningList(db,source,now+7)[0].etymologies[0].wordTitle,'al');
  // A legacy published snapshot lacks a source spelling. Never reconstruct it from private drafts.
  const legacy=structuredClone(db);const node=get(legacy,source);
  delete node.published.value.etymologySpellings;
  const origin=meaningList(legacy,source,now+7)[0].etymologies[0];
  assert.equal(origin.wordId,ref);assert.equal(origin.wordTitle,undefined);assert.equal(origin.note,'空');
});

test('W09: definition and origin prose preserve whitespace without admitting blank origins', async () => {
  const { parseWordMeanings } = await import('../dist/index.js');
  const meaning = { id:'00000000-0000-4000-8000-000000000001', partOfSpeechId:'00000000-0000-4000-8000-000000000002',
    definition:'　定義 \n', etymologies:[{id:'00000000-0000-4000-8000-000000000003',note:' 由来　'}] };
  assert.deepEqual(parseWordMeanings(JSON.stringify([meaning])),[meaning]);
  meaning.etymologies[0].note = '　 ';
  assert.throws(()=>parseWordMeanings(JSON.stringify([meaning])),e=>e.code==='bad-request');
});
