import { adminEditorUrl } from './admin-editor-url.mjs';
/** PB-05 / AC-45 / AC-54: JST author schedule independent of browser timezone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
const title=fixture.prefix+'-scheduled-secret';
test('PB-05: LA/UTC browsers input JST in the publication screen across author time zones and persist the same absolute instant',
 {timeout:90_000}, async()=>{
  assert.ok(base?.startsWith('http://127.0.0.1:'));
  const browser=await chromium.launch({headless:true});
  try{
    const author=await browser.newContext({timezoneId:'America/Los_Angeles'});
    await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const management=await author.newPage();
    await management.goto(base+'/admin/series/'+fixture.seriesA+'/publication');
    await management.getByLabel('領域').selectOption('stories');
    const row=management.locator('.publication-row').filter({
      has:management.getByRole('heading',{name:title,exact:true}),
    });
    await row.locator('.publication-date summary').click();
    await row.locator('input[type="datetime-local"]').waitFor();
    assert.ok((await row.innerText()).includes('JST'));
    await row.locator('input[type="datetime-local"]').fill('2031-02-03T09:15');
    await row.getByRole('button',{name:'日時を保存'}).click();
    await management.getByText('公開開始日時を更新しました。').waitFor();
    const fetchNode=async()=>{
      const result=await author.request.get(base+'/api/admin/nodes');
      assert.equal(result.status(),200);
      return (await result.json()).find(n=>n.id===fixture.scheduled);
    };
    assert.equal((await fetchNode()).publicSince,Date.parse('2031-02-03T00:15:00Z'));
    assert.equal((await author.request.get(base+'/api/public/items/'+fixture.scheduled)).status(),404);
    await management.reload();
    await management.getByLabel('領域').selectOption('stories');
    await row.locator('.publication-date summary').click();
    await row.locator('input[type="datetime-local"]').waitFor();
    assert.equal(await row.locator('input[type="datetime-local"]').inputValue(),'2031-02-03T09:15');

    const studio=await author.newPage();
    await studio.goto(await adminEditorUrl(studio, base, fixture.scheduled));
    await studio.getByRole('heading',{name:title+'を編集'}).waitFor();
    assert.equal(await studio.locator('.publication-editor input[type="datetime-local"]').count(),1,
      'publication date must be editable in every individual editor as well as the bulk grid');
    await row.locator('input[type="datetime-local"]').fill('2032-03-04T21:30');
    await row.getByRole('button',{name:'日時を保存'}).click();
    await management.getByText('公開開始日時を更新しました。').waitFor();
    assert.equal((await fetchNode()).publicSince,Date.parse('2032-03-04T12:30:00Z'));
    assert.equal((await author.request.get(base+'/api/public/items/'+fixture.scheduled)).status(),404);
    await author.close();

    const utcAuthor=await browser.newContext({timezoneId:'UTC'});
    await utcAuthor.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const utcManagement=await utcAuthor.newPage();
    await utcManagement.goto(base+'/admin/series/'+fixture.seriesA+'/publication');
    await utcManagement.getByLabel('領域').selectOption('stories');
    const utcRow=utcManagement.locator('.publication-row').filter({
      has:utcManagement.getByRole('heading',{name:title,exact:true}),
    });
    await utcRow.locator('.publication-date summary').click();
    await utcRow.locator('input[type="datetime-local"]').waitFor();
    assert.equal(await utcRow.locator('input[type="datetime-local"]').inputValue(),'2032-03-04T21:30',
      'JST editor values must not change with OS/browser timezone');
    await utcAuthor.close();
  }finally{await browser.close()}
});

test('W09 N19: JST end of range includes the entire selected second in both author lists', async()=>{
  const browser=await chromium.launch();
  try {
    const ctx=await browser.newContext({timezoneId:'America/Los_Angeles'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const stamp='2099-02-03T09:15:23', at=Date.parse('2099-02-03T00:15:23Z');
    const prefix=fixture.prefix+'-end-second-',headers={Origin:base};
    for(const offset of [-1,0,999,1000]){
      const result=await ctx.request.post(base+'/api/admin/nodes',{headers,data:{kind:'chapter',parentId:fixture.part,
        content:{title:prefix+offset,pages:[''],details:{}}}});
      assert.equal(result.status(),201);
      const {id}=await result.json();
      const published=await ctx.request.post(base+'/api/admin/nodes/'+id+'/publish',
        {headers,data:{expectedRevision:1,publicSince:at+offset}});
      assert.equal(published.status(),200,await published.text());
      assert.equal((await published.json()).publicSince,at+offset);
    }
    const page=await ctx.newPage(), admin=base+'/admin/series/'+fixture.seriesA;
    for(const grid of [false,true]){
      // The grid re-fetches after hydration, temporarily removing its SSR rows.
      const refreshed=grid?page.waitForResponse(r=>r.url()===base+'/api/admin/grid/chapter?seriesId='+fixture.seriesA):null;
      await page.goto(admin+(grid?'/stories/chapters':'/publication'));
      const waitForRows=expected=>page.waitForFunction(({prefix,expected})=>
        Boolean(document.querySelector('#__nuxt')?.__vue_app__) &&
        [...document.querySelectorAll('main tbody tr')].filter(row=>row.textContent.includes(prefix)).length===expected,
        {prefix,expected},{timeout:10000});
      if(grid){
        const response=await refreshed;
        assert.equal(response.status(),200);
        await response.finished();
        await waitForRows(4);
        await page.locator('details.advanced-filters summary').click();
        await page.locator('[data-grid-date-field]').selectOption('start');
      }
      else {
        await page.getByLabel('領域',{exact:true}).selectOption('stories');
        await page.locator('.publication-filters details.advanced-filters summary').click();
      }
      const matches=()=>page.locator('main tbody tr').filter({hasText:prefix});
      await waitForRows(4);
      assert.equal(await matches().count(),4);
      await page.locator(grid?'[data-grid-range-start]':'[aria-label="公開日時（開始・JST）"]').fill(stamp);
      await page.locator(grid?'[data-grid-range-end]':'[aria-label="公開日時（終了・JST）"]').fill(stamp);
      await waitForRows(2);
      const rows=await matches().allTextContents();
      assert.equal(rows.length,2,grid?'grid':'publication');
      for(const offset of [0,999])assert.ok(rows.some(row=>row.includes(prefix+offset)&&row.includes('09:15:23')));
    }
  } finally {await browser.close();}
});
