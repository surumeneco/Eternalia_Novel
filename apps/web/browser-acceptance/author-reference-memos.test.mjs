/** Series-scoped private references on all four actual author editors (G12). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback acceptance only');

test('G12: private same-series memo reference works in chapter, Tip, word and event editors without a write', { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({headless:true});
  const author = await browser.newContext({ viewport:{width:1280,height:900} });
  await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const anonymous = await browser.newContext();
  const created = [];
  const token = randomUUID();
  const body = 'memo-reference-' + token;
  const scope = id => base + '/api/admin/series/' + id + '/memos';
  try {
    for (const [series, suffix] of [[fixture.seriesA,'a'],[fixture.seriesB,'b']]) {
      const response = await author.request.post(scope(series), {headers:{Origin:base}, data:{title:'private-'+suffix+'-'+token,body,tags:[]}});
      assert.equal(response.status(),201,await response.text());
      created.push([series,await response.json()]);
    }
    const own = created[0][1], other = created[1][1];
    assert.equal((await anonymous.request.get(scope(fixture.seriesA))).status(),401);
    assert.equal((await anonymous.request.get(base+'/api/public/items/'+own.id)).status(),404);
    const routes = [['stories/chapters',fixture.chapter],['settings/tips',fixture.tip],['dictionaries/words',fixture.word],['timeline/events',fixture.event]];
    for (const [group,id] of routes) {
      const page = await author.newPage();
      const writes=[];
      page.on('request', req => {if(new URL(req.url()).pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(req.method())) writes.push(req.method()+' '+req.url());});
      try {
        const response = await page.goto(base+'/admin/series/'+fixture.seriesA+'/'+group+'/'+id+'/edit');
        assert.equal(response.status(),200,group);
        const panel=page.locator('.author-reference');
        await panel.waitFor();
        const title=page.locator('.studio-editor form input[maxlength="150"]').first();
        const original=await title.inputValue();
        const expected=group==='stories/chapters'?original:original+' ref';
        if(expected!==original) await title.fill(expected);
        await panel.locator('select').selectOption('memo');
        await panel.locator('input[type="search"]').fill(body);
        const button=panel.getByRole('button').filter({hasText:own.title});
        await button.waitFor();
        assert.equal(await panel.getByRole('button').filter({hasText:other.title}).count(),0,group+' other series');
        await button.click();
        assert.equal(await panel.locator('.reference-body').innerText(),body);
        assert.equal(await panel.getByText('作者専用の保存済みメモ（非公開）',{exact:true}).count(),1);
        assert.equal(await title.inputValue(),expected,group+' input retained');
        assert.deepEqual(writes,[],group+' must not write when referencing');
        if(expected!==original) await title.fill(original);
      } finally {await page.close();}
    }
  } finally {
    for(const [series,memo] of created){
      const response=await author.request.delete(scope(series)+'/'+memo.id,{headers:{Origin:base},data:{expectedRevision:memo.revision}});
      assert.ok(response.ok(),await response.text());
    }
    await browser.close();
  }
});
