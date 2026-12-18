/** A-IA04/06 + A-PB08: a single series-owned author publication route. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

export async function observePublicationRoute() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const out={};
  const browser=await chromium.launch({headless:true});
  try {
    const author=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await author.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anonymous=await browser.newContext({locale:'ja-JP'});
    const page=await author.newPage(), anon=await anonymous.newPage();
    const root='/admin/series/'+f.seriesA, path=root+'/publication';
    const read=async()=>{const r=await author.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return await r.json();};
    const before=await read();
    const row=id=>page.locator('.publication-row').filter({has:page.locator('input[type=checkbox][value="'+id+'"]')});
    await page.goto(base+root);
    await page.locator('a[href="'+path+'"]').click();await page.waitForURL(base+path);
    await row(f.word).waitFor();
    const byId=new Map(before.map(n=>[n.id,n]));
    const owner=n=>{while(n?.parentId)n=byId.get(n.parentId);return n?.id;};
    const expected=before.filter(n=>n.kind!=='series'&&owner(n)===f.seriesA).map(n=>n.id).sort();
    const ids=async()=> (await page.locator('.publication-row input[type=checkbox]').evaluateAll(els=>els.map(e=>e.value))).sort();
    out['出力.正規所属限定']=JSON.stringify(await ids())===JSON.stringify(expected)&&await page.getByLabel('シリーズを選択',{exact:true}).count()===0&&await row(f.seriesA).count()===0&&await row(f.languageB).count()===0;
    const editLink=await row(f.word).locator('.publication-actions a').getAttribute('href');
    out['出力.正規往復']=editLink===root+'/dictionaries/words/'+f.word+'/edit'&&(await page.getByRole('link',{name:'シリーズ管理へ戻る',exact:true}).getAttribute('href'))===root;
    await page.getByRole('link',{name:'シリーズ管理へ戻る',exact:true}).click();await page.waitForURL(base+root);
    await page.locator('a[href="'+path+'"]').waitFor();
    await page.goto(base+path+'?series='+f.seriesB+'&target='+f.word);await row(f.word).waitFor();
    await page.waitForFunction(()=>document.querySelector('.publication-filters select')?.value==='dictionaries');
    const good=await page.getByLabel('領域').inputValue()==='dictionaries'&&await row(f.languageB).count()===0;
    await page.goto(base+path+'?series='+f.seriesB+'&target='+f.languageB);await row(f.word).waitFor();
    out['出力.対象指定隔離']=good&&await page.getByLabel('領域').inputValue()==='all'&&JSON.stringify(await ids())===JSON.stringify(expected);
    const absent='/admin/series/'+randomUUID()+'/publication';
    await page.goto(base+absent);
    await page.locator('main [role=alert]').filter({hasText:'見つかりません'}).waitFor();
    out['出力.未登録シリーズ保護']=await page.locator('.publication-row').count()===0&&(await page.getByRole('link',{name:'シリーズ管理へ戻る',exact:true}).getAttribute('href'))==='/admin/series';
    const anonResponse=await anon.goto(base+path);await anon.getByRole('link',{name:'Discordでログイン'}).waitFor();
    out['出力.匿名保護']=anonResponse.status()===200&&await anon.locator('.publication-filters,.publication-row').count()===0&&!(await anon.locator('main').innerText()).includes(byId.get(f.hiddenTip).draft.title)&&(await anonymous.request.get(base+'/api/admin/nodes')).status()===401;
    await page.goto(base+'/admin/series/'+f.seriesA+'/edit');await page.locator('.studio-editor input[data-field="title"]').first().waitFor();
    const oldLink=await page.locator('main a[href^="/studio/publication"]').count();
    const oldPath='/studio/publication?series='+f.seriesA;
    const oldAuthor=await page.goto(base+oldPath),oldAnonymous=await anon.goto(base+oldPath);
    out['出力.旧経路廃止']=oldLink===0&&oldAuthor.status()===404&&oldAnonymous.status()===404&&await page.locator('.publication-filters,.publication-row').count()===0&&await anon.locator('.publication-filters,.publication-row').count()===0;
    const after=await read();const stable=ns=>JSON.stringify([...ns].sort((a,b)=>a.id.localeCompare(b.id)));
    out['出力.閲覧時変更なし']=stable(before)===stable(after);
    console.log('publication route observed',JSON.stringify(out));return out;
  } finally { await browser.close(); }
}
