import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

/** R22: actual anonymous search, real public DB fixtures; inject only the transport failure. */
export async function observeSearchContextFeedback() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL; assert.match(base??'', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:800}});
    const page=await context.newPage();page.setDefaultTimeout(20000);
    const main=page.locator('main.site-main');
    const series=main.locator('.search-filters select:has(option[value="'+fixture.seriesB+'"])');
    const query=main.getByLabel('検索語',{exact:true});
    const domain=main.locator('.search-filters select:has(option[value="dictionaries"])');
    const sort=main.locator('.search-filters select:has(option[value="recent"])');
    const status=main.locator('[role="status"]');
    const results=main.locator('.search-result a');
    const word=results.filter({hasText:fixture.prefix+'-visible-word'});
    const ready=()=>page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await page.goto(base+'/search?series='+fixture.seriesA);await ready();await word.waitFor();
    const fixed=await series.count()===0 && (await status.innerText()).includes(fixture.prefix+'-world-A') &&
      await main.getByText('公開中のシリーズを選び、ストーリー・設定集・辞書・年表から探します。',{exact:true}).count()===0 &&
      await page.locator('#global-navigation a[href="/search?series='+fixture.seriesA+'"]').count()===1;
    await domain.selectOption('tips');await sort.selectOption('title');await query.fill('missing-'+randomUUID());
    await status.filter({hasText:'：0'}).waitFor();
    const clear=main.getByRole('button',{name:'条件を解除',exact:true});
    let reset=await main.getByText('条件に一致する公開資料はありません。',{exact:true}).count()===1&&await clear.count()===1;
    if(reset){await clear.click();await word.waitFor();reset=await query.inputValue()===''&&await domain.inputValue()==='all'&&await sort.inputValue()==='recent'&&new URL(page.url()).searchParams.get('series')===fixture.seriesA;}
    await domain.selectOption('dictionaries');await query.fill(fixture.prefix+'-visible-word-body');await word.waitFor();
    const treePath='**/api/public/series/'+fixture.seriesA+'/tree';
    await page.route(treePath,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"transport unavailable"}'}));
    const failed=page.waitForResponse(r=>r.url().includes('/api/public/series/'+fixture.seriesA+'/tree')&&r.status()===503);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await failed;const alert=main.getByRole('alert');await alert.waitFor();
    let retry=await alert.innerText().then(s=>s.includes('公開資料を取得できませんでした。')&&!s.includes('シリーズの公開状態を確認'))&&await results.count()===0&&await query.inputValue()===fixture.prefix+'-visible-word-body'&&await domain.inputValue()==='dictionaries';
    await page.unroute(treePath);await alert.getByRole('button',{name:'再試行',exact:true}).click();await word.waitFor();
    retry=retry&&await query.inputValue()===fixture.prefix+'-visible-word-body'&&await domain.inputValue()==='dictionaries';
    await domain.selectOption('all');await query.fill(fixture.prefix+'-private-content');await status.filter({hasText:'：0'}).waitFor();
    let privacy=await results.count()===0&&!(await main.innerText()).includes(fixture.prefix+'-private-tip');
    await query.fill(fixture.prefix+'-only-in-B');await status.filter({hasText:'：0'}).waitFor();privacy=privacy&&await results.count()===0;
    await page.goto(base+'/search');await ready();await series.waitFor();
    const before=await main.getByText('検索対象のシリーズを選択してください。',{exact:true}).count()===1;
    await series.selectOption(fixture.seriesB);await results.filter({hasText:fixture.prefix+'-only-in-B'}).waitFor();
    const chosen=before&&new URL(page.url()).searchParams.get('series')===fixture.seriesB&&await series.count()===0;
    // Construct an actual published but empty series, then test a missing ID separately.
    const author=await browser.newContext();await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const headers={Origin:base};const create=await author.request.post(base+'/api/admin/nodes',{headers,data:{kind:'series',parentId:null,content:{title:'empty-'+randomUUID(),body:'',details:{}}}});
    assert.equal(create.status(),201,await create.text());const created=await create.json();
    const nodesResponse=await author.request.get(base+'/api/admin/nodes');assert.ok(nodesResponse.ok(),await nodesResponse.text());const revision=(await nodesResponse.json()).find(n=>n.id===created.id).revision;
    const publish=await author.request.post(base+'/api/admin/nodes/'+created.id+'/publish',{headers,data:{expectedRevision:revision}});
    assert.ok(publish.ok(),await publish.text());
    await page.goto(base+'/search?series='+created.id);await ready();await status.filter({hasText:'：0'}).waitFor();
    const empty=await main.getByText('公開中の資料はありません。',{exact:true}).count()===1&&await clear.count()===0;
    await page.goto(base+'/search?series='+randomUUID());await ready();await main.getByRole('alert').waitFor();
    privacy=privacy&&await results.count()===0&&!(await main.innerText()).includes(fixture.prefix+'-private-tip');
    const result={'出力.固定シリーズ':fixed,'出力.未選択からの確定':chosen,'出力.条件解除':reset,'出力.初期空':empty,'出力.取得失敗再試行':retry,'出力.公開範囲保持':privacy};
    console.log('search context feedback observed',JSON.stringify(result));return result;
  } finally {await browser.close();}
}
