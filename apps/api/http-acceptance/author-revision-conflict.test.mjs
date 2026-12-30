// Exploratory HTTP/PostgreSQL verification of the existing alpha revision
// contract. Synthetic author session, not real Discord OAuth/CSRF acceptance.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const web = process.env.HTTP_BASE_URL ?? 'http://127.0.0.1:3000';
const api = process.env.HTTP_API_URL ?? 'http://127.0.0.1:3001';

async function request(root, method, path, body) {
  const response = await fetch(root + path, {
    method,
    headers: {
      Cookie: 'eternalia_author=' + fixture.authorToken,
      Origin: web,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    redirect: 'manual',
  });
  return { status: response.status, body: await response.text() };
}
async function readManagedNodes() {
  const result = await request(api, 'GET', '/api/admin/nodes');
  assert.equal(result.status, 200, 'the synthetic author session must be valid');
  return JSON.parse(result.body);
}
async function createSeries() {
  const content = { title: '競合検査-' + randomUUID(), body: 'initial draft', details: {} };
  const response = await request(api, 'POST', '/api/admin/nodes', { kind: 'series', content });
  assert.equal(response.status, 201, response.body);
  return { id: JSON.parse(response.body).id, content };
}
async function publicItem(id) {
  const result = await fetch(api + '/api/public/items/' + id, { redirect: 'manual' });
  return { status: result.status, body: await result.text() };
}

test('two simultaneous edits through Nest and Nuxt have one winner and one revision conflict', async () => {
  const { id } = await createSeries();
  const attempts = [
    { root: api, title: 'direct-writer', body: 'direct draft' },
    { root: web, title: 'proxy-writer', body: 'proxy draft' },
  ];
  const replies = await Promise.all(attempts.map(({ root, title, body }) =>
    request(root, 'PATCH', '/api/admin/nodes/' + id, {
      expectedRevision: 1, content: { title, body, details: {} },
    })));
  assert.deepEqual(replies.map(r => r.status).sort(), [200, 409],
    'one stale write must be rejected even across HTTP entrypoints');
  const winningIndex = replies.findIndex(r => r.status === 200);
  const stored = (await readManagedNodes()).find(node => node.id === id);
  assert.equal(stored?.revision, 2, 'the winner must advance the revision exactly once');
  assert.equal(stored.draft.title, attempts[winningIndex].title);
  assert.equal(stored.draft.body, attempts[winningIndex].body);
  assert.equal((await publicItem(id)).status, 404,
    'saving a winning draft must not implicitly publish it');
});

test('stale publication and visibility requests do not alter a published snapshot', async () => {
  const { id } = await createSeries();
  const edit = await request(web, 'PATCH', '/api/admin/nodes/' + id, {
    expectedRevision: 1,
    content: { title: '公開候補', body: 'published revision two', details: {} },
  });
  assert.equal(edit.status, 200, edit.body);
  const stalePublish = await request(api, 'POST', '/api/admin/nodes/' + id + '/publish', {
    expectedRevision: 1,
  });
  assert.equal(stalePublish.status, 409, stalePublish.body);
  assert.equal((await publicItem(id)).status, 404, 'a stale publish must not reveal drafts');

  const publish = await request(web, 'POST', '/api/admin/nodes/' + id + '/publish', {
    expectedRevision: 2,
  });
  assert.equal(publish.status, 200, publish.body);
  const publishedBefore = await publicItem(id);
  assert.equal(publishedBefore.status, 200, publishedBefore.body);
  assert.equal(JSON.parse(publishedBefore.body).content.body, 'published revision two');

  const nextDraft = await request(api, 'PATCH', '/api/admin/nodes/' + id, {
    expectedRevision: 3,
    content: { title: '非公開改訂', body: 'unpublished revision three', details: {} },
  });
  assert.equal(nextDraft.status, 200, nextDraft.body);
  assert.equal((await readManagedNodes()).find(node => node.id === id)?.revision, 4);
  const beforeRejectedWrites = (await readManagedNodes()).find(node => node.id === id);
  for (const root of [api, web]) {
    const staleVisibility = await request(root, 'POST', '/api/admin/nodes/' + id + '/visibility', {
      expectedRevision: 3, isPublic: false, publicSince: null,
    });
    assert.equal(staleVisibility.status, 409, root + ': stale visibility');
    const staleRepublish = await request(root, 'POST', '/api/admin/nodes/' + id + '/publish', {
      expectedRevision: 3,
    });
    assert.equal(staleRepublish.status, 409, root + ': stale publication');
  }
  assert.deepEqual((await readManagedNodes()).find(node => node.id === id), beforeRejectedWrites,
    'stale operations must not change draft, revision, schedule or visibility');
  assert.deepEqual(await publicItem(id), publishedBefore,
    'unpublished draft and stale requests must not change the published projection');
});

test('W09: first publication commits the saved revision and its deadline together', async () => {
  const { id, content } = await createSeries();
  const url = '/api/admin/nodes/' + id;
  const read = async () => (await readManagedNodes()).find(n => n.id === id);
  const start = Date.parse('2099-01-01T01:02:03.456Z');
  const initial = await read();
  const schedule = await request(web, 'POST', url + '/publish', { expectedRevision: 1, publicSince: start });
  assert.equal(schedule.status, 200, schedule.body);
  assert.equal((await publicItem(id)).status, 404);
  const saved = await read();
  assert.equal(saved.publicSince, start);
  assert.equal(saved.published.sourceRevision, 1);
  assert.equal(saved.revision, 2);
  assert.equal(saved.draftUpdatedAt, initial.draftUpdatedAt);
  assert.equal((await request(api, 'POST', url + '/visibility', {
    expectedRevision: 1, isPublic: false, publicSince: null,
  })).status, 409);
  assert.deepEqual(await read(), saved);
  assert.equal((await request(api, 'PATCH', url, {
    expectedRevision: 2, content: { ...content, body: 'later' },
  })).status, 200);
  assert.deepEqual((await read()).published, saved.published);
  assert.equal((await publicItem(id)).status, 404);
  assert.equal((await request(web, 'POST', url + '/visibility', {
    expectedRevision: 3, isPublic: true, publicSince: null,
  })).status, 200);
  assert.equal(JSON.parse((await publicItem(id)).body).content.body, content.body);
});

test('W09: invalid dates cannot create a snapshot or clear a reservation', async () => {
  const { id } = await createSeries();
  for (const publicSince of ['', '2099-01', -1, false, 1.5, Number.MAX_SAFE_INTEGER]) {
    const response = await request(api, 'POST', '/api/admin/nodes/' + id + '/publish',
      { expectedRevision: 1, publicSince });
    assert.equal(response.status, 400, String(publicSince));
  }
  assert.equal((await publicItem(id)).status, 404);
  assert.equal((await readManagedNodes()).find(n => n.id === id).revision, 1);
});

test('CM-10: an unused series tag prevents deletion until the tag is removed', async () => {
  const { id } = await createSeries();
  const tags = '/api/admin/series/' + id + '/masters/tags';
  const created = await request(api, 'POST', tags, { group: 'tip', name: '主人公', order: 1 });
  assert.equal(created.status, 201, created.body);
  const tag = JSON.parse(created.body);
  const remove = () => request(web, 'POST', '/api/admin/nodes/' + id + '/soft-delete', { expectedRevision: 1 });
  assert.equal((await remove()).status, 400);
  assert.deepEqual(JSON.parse((await request(web, 'GET', tags)).body), [tag]);
  assert.ok((await request(api, 'DELETE', tags + '/' + tag.id, { expectedRevision: tag.revision })).status < 300);
  assert.equal((await remove()).status, 200);
});

test('W09: a disallowed manual order cannot rewrite draft or public ranks', async () => {
  const { id } = await createSeries();
  async function create(kind, parentId, title) {
    const response = await request(api, 'POST', '/api/admin/nodes', {kind, parentId, content:{title,body:'',details:{}}});
    assert.equal(response.status,201,response.body);
    return JSON.parse(response.body).id;
  }
  for (const [parentKind,kind] of [['category','tip'],['language','word']]) {
    const parentId = await create(parentKind,id,parentKind);
    const ids = [await create(kind,parentId,'a'),await create(kind,parentId,'b')];
    for (const child of ids) assert.equal((await request(web,'POST','/api/admin/nodes/'+child+'/publish',{expectedRevision:1})).status,200);
    const read = async () => (await readManagedNodes()).filter(n => ids.includes(n.id));
    const rows = await read();
    const body = {parentId,kind,orderedIds:[ids[1],ids[0]],expectedRevisions:Object.fromEntries(rows.map(n=>[n.id,n.revision]))};
    assert.equal((await request(web,'POST','/api/admin/order',body)).status,400,kind);
    assert.deepEqual(await read(),rows);
  }
});

test('W09: concurrent first reservations cannot overwrite one another', async () => {
  const { id } = await createSeries();
  const starts = [Date.parse('2098-12-25T14:00:00Z'),Date.parse('2099-10-11T21:00:00Z')];
  const responses = await Promise.all(starts.map((publicSince,i) => request(i ? api : web,'POST',
    '/api/admin/nodes/'+id+'/publish',{expectedRevision:1,publicSince})));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const saved = (await readManagedNodes()).find(n=>n.id===id);
  assert.equal(saved.revision,2);
  assert.equal(saved.publicSince,starts[responses.findIndex(r=>r.status===200)]);
  assert.equal(saved.published.sourceRevision,1);
  assert.equal((await publicItem(id)).status,404);
});

test('W09 D05: reject unowned draft fields at each depth without losing the prior snapshot', async () => {
  const {id:series}=await createSeries();
  const create=(kind,parentId,details={})=>request(web,'POST','/api/admin/nodes',
    {kind,parentId,content:{title:kind+'-'+randomUUID(),body:'',details}});
  const make=async(kind,parent,details)=>{
    const r=await create(kind,parent,details);
    assert.equal(r.status,201,r.body);
    return JSON.parse(r.body).id;
  };
  const category=await make('category',series);
  const tip=await make('tip',category);
  const pos=randomUUID();
  const language=await make('language',series,{wordClasses:JSON.stringify([{id:pos,name:'noun'}])});
  const origin={id:randomUUID(),note:' origin '};
  const meaning={id:randomUUID(),partOfSpeechId:pos,definition:' definition ',etymologies:[origin]};
  const word=await make('word',language,{meanings:JSON.stringify([meaning])});
  for(const id of [series,category,tip,language,word]) {
    assert.equal((await request(web,'POST','/api/admin/nodes/'+id+'/publish',{expectedRevision:1})).status,200);
  }
  const before=await readManagedNodes();
  const readerBefore=await publicItem(word);
  assert.equal(readerBefore.status,200);
  const bad=[
    [series,{year:'3'}],[category,{presets:JSON.stringify([{title:'x',extra:'x'}])}],
    [tip,{other:'private'}],[language,{wordClasses:JSON.stringify([{id:pos,name:'noun',other:'x'}])}],
    [language,{characters:JSON.stringify([{id:randomUUID(),glyph:'x',canStart:true,canEnd:true,nextIds:[],extra:true}])}],
    [word,{meanings:JSON.stringify([{...meaning,extra:'x'}])}],
    [word,{meanings:JSON.stringify([{...meaning,etymologies:[{...origin,wordTitle:'forged'}]}])}],
  ];
  for(const [id,details] of bad){
    const saved=before.find(n=>n.id===id);
    const response=await request(api,'PATCH','/api/admin/nodes/'+id,{expectedRevision:saved.revision,
      content:{...saved.draft,details:{...saved.draft.details,...details}}});
    assert.equal(response.status,400,JSON.stringify(details));
  }
  assert.equal((await create('tip',category,{other:'private'})).status,400);
  assert.equal((await create('word',language,{meanings:JSON.stringify([{...meaning,extra:'x'}])})).status,400);
  assert.deepEqual(await readManagedNodes(),before);
  assert.deepEqual(await publicItem(word),readerBefore);
});
