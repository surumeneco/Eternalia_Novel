import assert from 'node:assert/strict';
import {chromium} from 'playwright';
export async function observeOAuth() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
  const browser=await chromium.launch({headless:true});
  const raw='private-provider-marker-not-a-real-secret';
  try {
    let invalid=true, cancelled=true, noSession=true;
    for (const lang of ['ja','en']) {
      const context=await browser.newContext({locale:lang==='ja'?'ja-JP':'en-US'});
      await context.addCookies([{name:'eternalia-ui-language',value:lang,url:base}]);
      const page=await context.newPage();
      for (const [kind,query,reason] of [
        ['invalid',`state=${raw}&code=${raw}&redirect_uri=https%3A%2F%2Fexample.invalid`,lang==='ja'?'認可情報を確認できませんでした。':'The authorization response could not be verified.'],
        ['cancelled',`error=access_denied&error_description=${raw}`,lang==='ja'?'ログインが取り消されました。':'Sign-in was cancelled.'],
      ]) {
        const response=await page.goto(base+'/api/auth/discord/callback?'+query);
        const body=await page.locator('body').innerText();
        const url=new URL(page.url());
        const recovered=url.origin===base&&url.pathname==='/login'&&response?.ok()&&body.includes(reason)&&!body.includes(raw)&&!url.href.includes(raw)&&
          await page.locator('a[href="/api/auth/discord"]').count()===1&&await page.locator('a[href="/"]').count()>=1;
        if(kind==='invalid')invalid&&=!!recovered;else cancelled&&=!!recovered;
        const me=await context.request.get(base+'/api/auth/me');
        assert.ok(me.ok());noSession&&=!(await me.json()).authenticated&&!(await context.cookies()).some(c=>c.name==='eternalia_author');
        console.log('oauth-recovery',lang,kind,'status',response?.status(),'path',url.pathname,'recovered',!!recovered,'noSession',noSession);
      }
      await context.close();
    }
    return {'出力.無効応答安全回復':invalid,'出力.取消安全回復':cancelled,'出力.作者セッション非発行':noSession};
  } finally {await browser.close();}
}
