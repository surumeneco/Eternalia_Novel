import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

// Real Nuxt proxy/SSR + Nest author guard + disposable PostgreSQL. The CAT
// driver observes response values, not the expected test verdict.
export async function observeEditorEntry() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.notEqual(process.env.NODE_ENV, 'production');
  const base = process.env.HTTP_BASE_URL;
  assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
  const f = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
  const cookie = token => token ? { Cookie: 'eternalia_author=' + token } : {};
  const request = async (path, token = f.authorToken, method = 'GET', data) => {
    const r = await fetch(base + path, { method, redirect: 'manual', headers: {
      ...cookie(token), ...(method === 'GET' ? {} : { Origin: base, 'Content-Type': 'application/json' }),
    }, ...(data === undefined ? {} : {body:JSON.stringify(data)}) });
    const text = await r.text();
    let body; try { body=JSON.parse(text); } catch { body=null; }
    return {status:r.status,body,text,cache:r.headers.get('cache-control')??''};
  };
  const api = (series, kind, id) => '/api/admin/series/' + encodeURIComponent(series) + '/editor-entry/' + encodeURIComponent(kind) + '/' + encodeURIComponent(id);
  const stamp = 'entry-private-' + randomUUID();
  const created = await request('/api/admin/nodes', f.authorToken, 'POST', {kind:'series',content:{title:stamp,body:stamp+'-body-'+ 'x'.repeat(60000),details:{}}});
  assert.equal(created.status,201,created.text);
  const deleted = await request('/api/admin/nodes', f.authorToken, 'POST', {kind:'chapter',parentId:f.part,content:{title:stamp+'-deleted',body:'',details:{}}});
  assert.equal(deleted.status,201,deleted.text);
  const removed=await request('/api/admin/nodes/'+deleted.body.id+'/soft-delete',f.authorToken,'POST',{expectedRevision:1});
  assert.equal(removed.status,200,removed.text);
  const responseLabel = r => {
    if(r.status===200 && r.body && Object.keys(r.body).length===1 && typeof r.body.admitted==='boolean')return r.body.admitted?'admitted':'denied';
    return 'unexpected:' + r.status;
  };
  const valid = [['series',f.seriesA],['volume',f.volume],['part',f.part],['chapter',f.chapter],['category',f.category],['tip',f.tip],['tipSection',f.section],['language',f.language],['word',f.word],['grammar',f.grammar],['periodization',f.period],['event',f.event]];
  const [positive,foreign,wrong,missing,softDeleted,anon,outsider,all,html] = await Promise.all([
    request(api(f.seriesA,'chapter',f.chapter)),request(api(f.seriesB,'chapter',f.chapter)),request(api(f.seriesA,'word',f.chapter)),
    request(api(f.seriesA,'chapter',randomUUID())),request(api(f.seriesA,'chapter',deleted.body.id)),request(api(f.seriesA,'chapter',f.chapter),null),request(api(f.seriesA,'chapter',f.chapter),f.outsiderToken),
    Promise.all(valid.map(([kind,id])=>request(api(f.seriesA,kind,id)))),request('/admin/series/'+f.seriesA+'/stories/chapters/'+f.chapter+'/edit'),
  ]);
  assert.equal(html.status,200,'real SSR did not render');
  assert.ok(html.text.includes('admin-editor-page'),'real editor route was not rendered');
  const output={
    '出力.正規HTTP':positive.status,'出力.正規応答':responseLabel(positive),
    '出力.異系列応答':responseLabel(foreign),'出力.異種応答':responseLabel(wrong),
    '出力.不存在応答':responseLabel(missing),'出力.削除応答':responseLabel(softDeleted),
    '出力.匿名HTTP':anon.status,'出力.非作者HTTP':outsider.status,
    '出力.キャッシュ制御':positive.cache,'出力.正規種別数':all.filter(r=>responseLabel(r)==='admitted').length,
    '出力.SSR非対象本文':html.text.includes(stamp+'-body-'),
  };
  console.log('editor entry observed', JSON.stringify(output));
  console.log('editor entry evidence', JSON.stringify({responseBytes:Buffer.byteLength(positive.text),ssrBytes:Buffer.byteLength(html.text),kinds:valid.map(([kind],i)=>[kind,all[i].status,responseLabel(all[i])])}));
  return output;
}
