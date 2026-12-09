import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

/** A-CW02/04: disposable real author DB, exact same-series rows, inject only GET failures. */
export async function observeGridStateFeedback() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:800}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='grid-feedback-'+randomUUID(), headers={Origin:base};
    async function request(method,path,data){const response=await ctx.request.fetch(base+path,{method,headers,data});assert.ok(response.ok(),`${method} ${path}: ${response.status()} ${await response.text()}`);return response.json();}
    const make=async(kind,parentId,suffix,details={})=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body:'',details}})).id;
    const s=await make('series',null,'series');const root='/admin/series/'+s;
    const page=await ctx.newPage();page.setDefaultTimeout(20000);const main=page.locator('main.site-main');
    const rows=main.locator('.admin-node-grid tbody tr');const controls=main.locator('.grid-controls');
    const exact=text=>main.getByText(text,{exact:true});const clear=main.getByRole('button',{name:'条件を解除',exact:true});
    const ready=()=>page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    async function open(path){await page.goto(base+path);await ready();await controls.waitFor();}
    await open(root+'/settings/categories');
    const initial=await exact('カテゴリはまだありません。').count()===1&&await clear.count()===0&&await main.locator('a[href="'+root+'/create/category/'+s+'"]').count()===1;
    await open(root+'/dictionaries/words');
    const noParent=await exact('先に言語を作成してください。').count()===1&&await main.locator('.grid-create a[href="'+root+'/dictionaries"]').count()===1&&await main.locator('.grid-create a[href*="/create/word/"]').count()===0;
    const a=await make('category',s,'category-A'),b=await make('category',s,'category-B');const tagPath='/api/admin/series/'+s+'/masters/tags', tagName='catalog-'+randomUUID();
    const tag=await request('POST',tagPath,{group:prefix,name:tagName,order:0});
    const tip=await make('tip',a,'tip',{tagIds:JSON.stringify([tag.id])});
    const before=await request('GET','/api/admin/nodes');
    await open(root+'/settings/tips');const row=rows.filter({hasText:prefix+'-tip'});await row.waitFor();await row.getByText(tagName,{exact:false}).waitFor();
    const parent=main.locator('select[data-parent-filter="category"]');const query=main.getByRole('searchbox',{name:'設定を検索',exact:true});
    const selected=await exact('カテゴリを選択してください。').count()===1&&await parent.inputValue()===''&&await main.locator('.grid-create a[href*="/create/tip/"]').count()===0&&await rows.count()===1;
    await parent.selectOption(b);await query.fill('no-match-'+prefix);await page.waitForFunction(()=>document.querySelectorAll('main .admin-node-grid tbody tr').length===0);
    let filtered=await exact('条件に一致する設定はありません。').count()===1&&await clear.count()===1&&await parent.inputValue()===b&&await query.inputValue()==='no-match-'+prefix&&await main.locator('.grid-create a[href="'+root+'/create/tip/'+b+'"]').count()===1;
    if(await clear.count()===1){await clear.click();await row.waitFor();filtered&&=await parent.inputValue()===''&&await query.inputValue()===''&&new URL(page.url()).pathname===root+'/settings/tips';}
    const url='**/api/admin/grid/**';const fail=code=>page.route(url,r=>r.fulfill({status:code,contentType:'application/json',body:'{"message":"synthetic read failure","statusCode":'+code+'}'}));
    const retry=main.getByRole('button',{name:'再試行',exact:true});
    await fail(503);await page.goto(base+root+'/settings/tips');await ready();await retry.waitFor();
    let recovery=await exact('設定一覧を読み込めませんでした。').count()===1&&await rows.count()===0&&await controls.count()===0&&!(await main.innerText()).includes('DB設定');
    await page.unroute(url);await retry.click();await row.waitFor();recovery&&=await rows.count()===1&&await retry.count()===0;
    let denied=true;
    for(const [code,label,href] of [[401,'認証されていません。再度ログインしてください。','/login'],[403,'この操作を行う権限がありません。','/']]){
      await fail(code);await page.goto(base+root+'/settings/tips');await ready();await main.locator('[role="alert"]').first().waitFor();
      denied&&=await exact(label).count()===1&&await main.locator('[role="alert"] a[href="'+href+'"]').count()===1&&await rows.count()===0&&await controls.count()===0&&await retry.count()===0;
      await page.unroute(url);
    }
    await open(root+'/settings/tips');await row.waitFor();
    const tagUrl=base+tagPath;
    let tagCalls=0, readFail=true, writeCalls=0;
    const capture=r=>{if(r.url().startsWith(base+'/api/admin/')&&['POST','PUT','PATCH','DELETE'].includes(r.method()))writeCalls++;};
    page.on('request',capture);
    const tagHandler=async r=>{tagCalls++;if(readFail)await r.fulfill({status:503,contentType:'application/json',body:'{"message":"synthetic tag read failure"}'});else await r.continue();};
    await page.route(tagUrl,tagHandler);
    await open(root+'/settings/tips');await row.waitFor();
    const tagAlert=main.locator('[role="alert"]').filter({hasText:'タグマスタを取得できません'});
    await tagAlert.waitFor();
    await parent.selectOption(a);await query.fill(tagName);
    await page.waitForFunction(()=>document.querySelectorAll('main .admin-node-grid tbody tr').length===0);
    const tagRetry=tagAlert.getByRole('button',{name:'再試行',exact:true});
    const count=main.locator('.grid-filter-summary p');
    const incomplete=exact('タグ名による検索結果は未確認です。');
    let tagRecovery=await tagRetry.count()===1&&await exact('条件に一致する設定はありません。').count()===0&&await incomplete.count()===1&&await count.count()===0;
    // A partial nonzero title match is equally not the complete tag-name result.
    await query.fill(prefix+'-tip');await row.waitFor();
    tagRecovery&&=await incomplete.count()===1&&await count.count()===0;
    await query.fill('');await row.waitFor();
    tagRecovery&&=await incomplete.count()===0&&await count.count()===1&&/表示\s+1\s*件/.test(await count.innerText());
    await query.fill(tagName);
    await page.waitForFunction(()=>document.querySelectorAll('main .admin-node-grid tbody tr').length===0);
    let tagBoundary=false;
    if(await tagRetry.count()===1){
      const failedCalls=tagCalls;readFail=false;
      const [response]=await Promise.all([page.waitForResponse(r=>r.url()===tagUrl&&r.status()===200),tagRetry.click()]);
      await response.finished();await row.waitFor();
      tagRecovery&&=await tagAlert.count()===0&&(await row.innerText()).includes(tagName)&&await incomplete.count()===0&&await count.count()===1&&/表示\s+1\s*件/.test(await count.innerText());
      tagBoundary=await query.inputValue()===tagName&&await parent.inputValue()===a&&tagCalls>failedCalls&&writeCalls===0&&new URL(page.url()).pathname===root+'/settings/tips';
    }
    await page.unroute(tagUrl,tagHandler);page.off('request',capture);
    await open(root+'/settings/tips');await row.waitFor();
    const stable=ns=>JSON.stringify([...ns].sort((a,b)=>a.id.localeCompare(b.id)));
    const preserved=await rows.count()===1&&await row.locator('a[href="'+root+'/settings/tips/'+tip+'/edit"]').count()===1&&stable(before)===stable(await request('GET','/api/admin/nodes'));
    const result={'出力.初期空':initial,'出力.親未登録':noParent,'出力.親選択待ち':selected,'出力.絞込0件解除':filtered,'出力.取得失敗再試行':recovery,'出力.認証認可失敗分離':denied,'出力.所属保存境界':preserved,'出力.タグ取得失敗と再試行':tagRecovery,'出力.タグ復旧時の所属入力保持':tagBoundary};
    console.log('grid state feedback observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
