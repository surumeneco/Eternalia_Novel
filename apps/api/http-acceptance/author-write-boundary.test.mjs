// Exploratory HTTP acceptance for author mutation request headers.
// These synthetic sessions are seeded in an explicitly disposable database;
// this is not real Discord OAuth, browser CSRF or normative CAT evidence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const web = process.env.HTTP_BASE_URL ?? 'http://127.0.0.1:3000';
const api = process.env.HTTP_API_URL ?? 'http://127.0.0.1:3001';
const roots = [web, api];

async function authorRead(root, path) {
  const response = await fetch(root + path, {
    headers: { Cookie: 'eternalia_author=' + fixture.authorToken },
  });
  assert.equal(response.status, 200, root + path + ' author precondition');
  return response.json();
}

// Every request is authenticated with the *valid* author fixture, so a 403
// establishes the header trust boundary rather than an invalid session.
const writes = [
  ['create node', 'POST', '/api/admin/nodes', {
    kind: 'series', content: { title: 'denied-header-series', body: '', details: {} },
  }],
  ['edit draft', 'PATCH', '/api/admin/nodes/' + fixture.chapter, {
    expectedRevision: 1,
    content: { title: 'denied-header-edit', body: 'not-persisted', details: {} },
  }],
  ['publish draft', 'POST', '/api/admin/nodes/' + fixture.chapter + '/publish', {
    expectedRevision: 1,
  }],
  ['change visibility', 'POST', '/api/admin/nodes/' + fixture.chapter + '/visibility', {
    expectedRevision: 1, isPublic: false, publicSince: null,
  }],
  ['reorder', 'POST', '/api/admin/order', {
    parentId: fixture.seriesA, kind: 'volume', orderedIds: [fixture.volume],
    expectedRevisions: { [fixture.volume]: 1 },
  }],
  ['create memo', 'POST', ('/api/admin/series/'+fixture.seriesA+'/memos'), {
    title: 'denied-header-memo', body: 'not-persisted', tags: [],
  }],
];
const invalidHeaders = [
  ['missing Origin', undefined, 'application/json'],
  ['cross-site Origin', 'https://untrusted.invalid', 'application/json'],
  ['opaque Origin', 'null', 'application/json'],
  ['text/plain media type', web, 'text/plain'],
  ['missing media type', web, undefined],
];

test('registered author can still read private management data through both HTTP boundaries', async () => {
  assert.ok(fixture.authorToken, 'synthetic author token is required');
  for (const root of roots) {
    const nodes = await authorRead(root, '/api/admin/nodes');
    const memos = await authorRead(root, ('/api/admin/series/'+fixture.seriesA+'/memos'));
    assert.ok(nodes.some(node => node.id === fixture.chapter), 'missing seeded chapter');
    assert.ok(Array.isArray(memos));
  }
});

test('invalid Origin/media type never mutates author state through Nest or Nuxt', async () => {
  const nodesBefore = await authorRead(api, '/api/admin/nodes');
  const memosBefore = await authorRead(api, ('/api/admin/series/'+fixture.seriesA+'/memos'));
  const publicBefore = await fetch(api + '/api/public/items/' + fixture.chapter);
  assert.equal(publicBefore.status, 200);
  const publicBodyBefore = await publicBefore.text();

  for (const root of roots) {
    for (const [headerCase, origin, contentType] of invalidHeaders) {
      for (const [operation, method, path, payload] of writes) {
        const headers = { Cookie: 'eternalia_author=' + fixture.authorToken };
        if (origin !== undefined) headers.Origin = origin;
        if (contentType !== undefined) headers['Content-Type'] = contentType;
        const response = await fetch(root + path, {
          method, headers, body: Buffer.from(JSON.stringify(payload)),
          redirect: 'manual',
        });
        assert.equal(response.status, 403,
          `${root} ${operation}: ${headerCase} must reject a valid author session`);
      }
    }
  }

  assert.deepEqual(await authorRead(api, '/api/admin/nodes'), nodesBefore,
    'denied writes must not change any draft or revision');
  assert.deepEqual(await authorRead(api, ('/api/admin/series/'+fixture.seriesA+'/memos')), memosBefore,
    'denied writes must not create a memo');
  const publicAfter = await fetch(api + '/api/public/items/' + fixture.chapter);
  assert.equal(publicAfter.status, 200);
  assert.equal(await publicAfter.text(), publicBodyBefore,
    'denied writes must not alter published snapshots');
});

// Scoped author catalog: independent real HTTP boundaries and disposable DB.
test('series-scoped memo and tag CRUD rejects cross-series access and preserves private data', async () => {
  const prefix='scoped-http-'+crypto.randomUUID();
  const seriesA=fixture.seriesA,seriesB=fixture.seriesB;
  assert.ok(seriesA&&seriesB&&seriesA!==seriesB);
  const path=(series,area)=>'/api/admin/series/'+series+'/'+area;
  async function request(root,method,p,data,authenticated=true){
    const response=await fetch(root+p,{method,headers:{...(authenticated?{Cookie:'eternalia_author='+fixture.authorToken}:{}),...(data?{Origin:web,'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})});
    const raw=await response.text();let value;try{value=JSON.parse(raw);}catch{value=raw;}return {status:response.status,value};
  }
  const aTags=path(seriesA,'masters/tags'),bTags=path(seriesB,'masters/tags');
  const aMemos=path(seriesA,'memos'),bMemos=path(seriesB,'memos');
  const createTag={group:prefix,name:'shared name',order:0};
  const ta=await request(api,'POST',aTags,createTag),tb=await request(web,'POST',bTags,createTag);
  assert.equal(ta.status,201);assert.equal(tb.status,201);assert.notEqual(ta.value.id,tb.value.id);
  assert.equal(ta.value.seriesId,seriesA);assert.equal(tb.value.seriesId,seriesB);
  const data={title:prefix,body:'private-only-'+prefix,tags:[ta.value.id]};
  const ma=await request(web,'POST',aMemos,data);assert.equal(ma.status,201);assert.equal(ma.value.seriesId,seriesA);
  const id=ma.value.id;
  for(const root of roots){
    assert.equal((await request(root,'GET',aMemos,undefined,false)).status,401);
    assert.equal((await request(root,'GET',aTags,undefined,false)).status,401);
    const a=await authorRead(root,aMemos),b=await authorRead(root,bMemos);
    assert.ok(a.some(m=>m.id===id));assert.ok(!b.some(m=>m.id===id));
    assert.deepEqual((await request(root,'GET',aMemos+'/'+id)).value,ma.value);
    assert.equal((await request(root,'GET',bMemos+'/'+id)).status,404);
    assert.equal((await request(root,'PATCH',bMemos+'/'+id,{...data,expectedRevision:1})).status,404);
    assert.equal((await request(root,'DELETE',bMemos+'/'+id,{expectedRevision:1})).status,404);
    assert.equal((await request(root,'POST',aMemos,{...data,tags:[tb.value.id]})).status,400);
    assert.equal((await request(root,'PATCH',aMemos+'/'+id,{...data,tags:[tb.value.id],expectedRevision:1})).status,400);
    assert.equal((await request(root,'PATCH',bTags+'/'+ta.value.id,{...createTag,expectedRevision:1})).status,404);
    assert.equal((await request(root,'DELETE',aTags+'/'+ta.value.id,{expectedRevision:1})).status,409);
    assert.equal((await request(root,'GET','/api/admin/memos')).status,404,'legacy memo endpoint removed');
    assert.equal((await request(root,'GET','/api/admin/masters/tags')).status,404,'legacy tag endpoint removed');
    const publicMemo=await request(root,'GET','/api/public/items/'+id,undefined,false);
    assert.equal(publicMemo.status,404);assert.ok(!JSON.stringify(publicMemo.value).includes(prefix));
    assert.equal((await request(root,'DELETE',aMemos+'/'+id,{expectedRevision:2})).status,409);
  }
  assert.equal((await request(web,'DELETE',aMemos+'/'+id,{expectedRevision:1})).status,200);
  for(const root of roots){
    assert.equal((await request(root,'GET',aMemos+'/'+id)).status,404);
    assert.ok(!(await authorRead(root,aMemos)).some(m=>m.id===id));
  }
  assert.equal((await request(api,'DELETE',aTags+'/'+ta.value.id,{expectedRevision:1})).status,200);
  assert.equal((await request(api,'DELETE',bTags+'/'+tb.value.id,{expectedRevision:1})).status,200);
});
