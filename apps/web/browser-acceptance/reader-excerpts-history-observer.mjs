import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

/** Actual public projection and browser history; use only disposable test data. */
export async function observeReaderExcerptsHistory() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    const author=await browser.newContext();await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='excerpt-'+randomUUID(), headers={Origin:base};
    const family='👩‍👩‍👧‍👦', tail='全文末尾-'+prefix;
    const body='｜漢字《かんじ》[[page]]'+'a'.repeat(145)+family+'終'+tail;
    const expected='漢字 '+'a'.repeat(145)+family+'終…';
    async function request(method,path,data){const response=await author.request.fetch(base+path,{method,headers,data});assert.ok(response.ok(),`${method} ${path}: ${response.status()} ${await response.text()}`);return response.json();}
    async function make(kind,parentId,title,published=true,source=body){const n=await request('POST','/api/admin/nodes',{kind,parentId,content:{title,body:source,details:{}}});if(published){const row=(await request('GET','/api/admin/nodes')).find(x=>x.id===n.id);await request('POST','/api/admin/nodes/'+n.id+'/publish',{expectedRevision:row.revision});}return n.id;}
    const s=await make('series',null,prefix+'-world');const cat=await make('category',s,prefix+'-category');const other=await make('category',s,prefix+'-other');const tip=await make('tip',cat,prefix+'-same');const tip2=await make('tip',other,prefix+'-same');await make('tip',cat,prefix+'-private',false);
    const root='/series/'+s, detail=root+'/settings/'+cat+'/'+tip;
    const page=await ctx.newPage();page.setDefaultTimeout(20000);const main=page.locator('main.site-main');
    const ready=()=>page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    async function open(path){await page.goto(base+path);await ready();}
    async function card(href){
      const summary=main.locator('a.card-link[href="'+href+'"] .card-link-summary');await summary.waitFor();
      const clamped=await summary.evaluate(el=>el.scrollHeight>el.clientHeight&&Math.abs(el.clientHeight-3*parseFloat(getComputedStyle(el).lineHeight))<=1);
      return clamped&&await summary.textContent()===expected.slice(0,-1)+tail;
    }
    await open('/');const home=await card(root);
    await open('/series');const series=await card(root);
    await open(root+'/settings');
    const category=main.locator('a.card-link[href="'+root+'/settings/'+cat+'"]');
    await category.waitFor();
    const noDescription=await category.locator('.card-link-summary').count()===0;
    await open(root+'/settings/'+cat);
    const listing=noDescription&&await card(detail);
    await open('/search?series='+s);
    const query=main.getByRole('searchbox');const domain=main.locator('#public-search-domain');const sort=main.locator('#public-search-sort');
    const rows=main.locator('.search-result');const row=rows.filter({has:page.locator('a[href="'+detail+'"]')});
    await domain.selectOption('tips');await sort.selectOption('title');await query.fill(prefix+'-same');
    await page.waitForFunction(()=>document.querySelectorAll('main .search-result').length===2);
    await row.waitFor();
    const summary=row.locator('.result-summary');await summary.waitFor();
    const search=await summary.textContent()===expected && !(await summary.textContent()).includes(tail) && (await row.locator('[id^="result-context-"]').textContent()).includes(prefix+'-category') && await rows.filter({has:page.locator('a[href="'+root+'/settings/'+other+'/'+tip2+'"]')}).count()===1;
    const expectedFilters=()=>new URL(page.url()).searchParams.get('series')===s&&new URL(page.url()).searchParams.get('q')===prefix+'-same'&&new URL(page.url()).searchParams.get('domain')==='tips'&&new URL(page.url()).searchParams.get('sort')==='title';
    // The URL must be current before navigating, not merely a component's transient input.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const historyUrl=expectedFilters();
    await row.locator('a').click();await page.waitForURL(base+detail);await main.locator('.rich-content').first().waitFor();
    const full=(await main.innerText()).includes(tail)&&await main.locator('ruby rt').filter({hasText:'かんじ'}).count()>0;
    await page.goBack();await query.waitFor();await ready();
    const back=await query.inputValue()===prefix+'-same'&&await domain.inputValue()==='tips'&&await sort.inputValue()==='title'&&await rows.count()===2&&expectedFilters();
    await page.reload();await query.waitFor();await ready();
    const reload=await query.inputValue()===prefix+'-same'&&await domain.inputValue()==='tips'&&await sort.inputValue()==='title'&&await rows.count()===2&&expectedFilters();
    await open('/search?series='+s+'&q='+encodeURIComponent(prefix+'-same')+'&domain=tips&sort=title');await query.waitFor();
    const direct=await query.inputValue()===prefix+'-same'&&await domain.inputValue()==='tips'&&await sort.inputValue()==='title'&&await rows.count()===2;
    await query.fill('no-match-'+prefix);await main.getByText('条件に一致する公開資料はありません。',{exact:true}).waitFor();
    const clear=main.getByRole('button',{name:'条件を解除',exact:true});await clear.click();await row.waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const url=new URL(page.url());const reset=await query.inputValue()===''&&await domain.inputValue()==='all'&&await sort.inputValue()==='recent'&&url.searchParams.get('series')===s&&!url.searchParams.has('q')&&!url.searchParams.has('domain')&&!url.searchParams.has('sort');
    await open('/search?series='+s+'&domain=invalid&sort=invalid');await query.waitFor();
    const invalid=await domain.inputValue()==='all'&&await sort.inputValue()==='recent';
    const privacy=full&&invalid&&await rows.count()===4&&!(await main.innerText()).includes(prefix+'-private')&&!(await main.innerText()).includes(fixture.prefix+'-only-in-B');
    const english='A simple tale. '.repeat(14).slice(0,206);
    const volume=await make('volume',s,prefix+'-volume',true,english);
    await open(root+'/stories');
    const description=main.locator('a[href="'+root+'/stories/'+volume+'"] .card-link-summary');
    for(const width of [600,640,700]){
      await page.setViewportSize({width,height:844});
      assert.equal(await description.textContent(),english);
      const lines=await description.evaluate(el=>{
        const lineHeight=parseFloat(getComputedStyle(el).lineHeight);
        return [Math.round(el.clientHeight/lineHeight), Math.round(el.scrollHeight/lineHeight)];
      });
      assert.ok(lines[0]<=3 && lines[0]===lines[1],'the 206-character summary fits without clipping at '+width);
      if(width===640)assert.equal(lines[0],3);
    }
    const result={'出力.ホーム抜粋':home,'出力.シリーズ一覧抜粋':series,'出力.領域一覧抜粋':listing,'出力.検索抜粋':search,'出力.検索条件復帰':historyUrl&&back&&reload&&direct,'出力.条件解除':reset,'出力.公開境界保持':privacy};
    console.log('reader excerpts history observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
