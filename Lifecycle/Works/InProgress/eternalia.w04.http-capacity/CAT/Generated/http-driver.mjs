import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

export async function httpFixture() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
  const web = process.env.HTTP_BASE_URL;
  const api = process.env.HTTP_API_URL;
  for (const url of [web, api]) assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.ok(fixture.authorToken);
  async function request(root, method, path, payload) {
    const response = await fetch(root + path, { method, redirect: 'manual',
      headers: { Cookie: 'eternalia_author=' + fixture.authorToken, Origin: web, 'Content-Type': 'application/json' },
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
    return { status: response.status, headers: response.headers, body: await response.text() };
  }
  async function create(root, kind, parentId, content) {
    const r = await request(root, 'POST', '/api/admin/nodes', { kind, parentId, content });
    assert.equal(r.status, 201, `create ${kind}: ${r.status}`);
    return JSON.parse(r.body).id;
  }
  async function read(id) {
    const r = await request(api, 'GET', '/api/admin/nodes');
    assert.equal(r.status, 200);
    const result = JSON.parse(r.body).find(x => x.id === id);
    assert.ok(result, 'author node missing');
    return result;
  }
  return { fixture, web, api, request, create, read };
}
export async function observeMaxChapter(rootName = 'web', character = '文') {
  const f = await httpFixture(); const root = f[rootName];
  const title = 'capacity-' + randomUUID();
  const id = await f.create(root, 'chapter', f.fixture.part, { title, body: '公開稿', details: {}, pages: ['公開稿'] });
  const pub = await f.request(root, 'POST', `/api/admin/nodes/${id}/publish`, { expectedRevision: 1 });
  assert.equal(pub.status, 200);
  const before = await f.read(id);
  const pages = [character.repeat(49996), character.repeat(49996)];
  const body = pages.join('[[page]]');
  assert.equal(body.length, 100000);
  const content = { title, body, details: {}, pages };
  const payload = { expectedRevision: before.revision, content };
  const bytes = Buffer.byteLength(JSON.stringify(payload));
  assert.ok(bytes > 512 * 1024);
  const r = await f.request(root, 'PATCH', `/api/admin/nodes/${id}`, payload);
  const after = await f.read(id);
  const same = after.revision === before.revision + 1 && after.draft.body === body && JSON.stringify(after.draft.pages) === JSON.stringify(pages);
  const unchanged = JSON.stringify(after.published) === JSON.stringify(before.published) && after.isPublic === before.isPublic && after.publicSince === before.publicSince;
  console.log('chapter-capacity',rootName,'bytes',bytes,'status',r.status,'stored',same,'publishedUnchanged',unchanged);
  assert.ok([200,413].includes(r.status), 'unexpected HTTP status ' + r.status);
  if(r.status===413) assert.deepEqual(after,before,'parser rejection changed stored state');
  return { output: { '出力.保存保持': r.status === 200 && same, '出力.公開稿維持': unchanged }, f, id, content, after };
}
export function createDriver(){return { async prepare(){},async observeState(){return {}},async trigger(name){assert.equal(name,'最大本文保存');return (await observeMaxChapter()).output;}}}
