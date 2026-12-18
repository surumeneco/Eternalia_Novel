/** A-IA05/E16: canonical order routes exclusively; real disposable HTTP/DB/browser. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
export async function observeOrderRoute() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL; assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const author=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await author.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anonymous=await browser.newContext({locale:'ja-JP'});
    const page=await author.newPage(), anon=await anonymous.newPage();
    const read=async()=>{const r=await author.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return await r.json();};
    const before=await read(), root='/admin/series/'+f.seriesA;
    const scopes=[['series',null,'/admin/series'],['volume',f.seriesA,root+'/stories/volumes'],['part',f.volume,root+'/stories/parts'],['chapter',f.part,root+'/stories/chapters'],['category',f.seriesA,root+'/settings/categories'],['tipSection',f.tip,root+'/settings/sections'],['language',f.seriesA,root+'/dictionaries'],['grammar',f.language,root+'/dictionaries/grammar'],['periodization',f.seriesA,root+'/timeline/periods'],['event',f.period,root+'/timeline/events']];
    let scoped=true, roundtrip=true;
    for(const [kind,parent,grid] of scopes){
      const path=parent===null?'/admin/series/order':root+'/order/'+kind+'/'+parent;
      const response=await page.goto(base+path); assert.equal(response.status(),200);
      await page.locator('.order-list li > span').first().waitFor();
      const expected=before.filter(n=>n.kind===kind&&n.parentId===parent).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)).map(n=>n.draft.title);
      const actual=await page.locator('.order-list li > span').allInnerTexts();
      scoped&&=JSON.stringify(actual)===JSON.stringify(expected)&&await page.locator('main select').count()===0;
      const back=page.getByRole('link',{name:'管理一覧に戻る',exact:true});
      roundtrip&&=(await back.getAttribute('href'))===grid;
      // Exercise a real return from each scope, not only a URL string.
      await back.click(); await page.waitForURL(u=>u.pathname===grid);
      await page.locator('.admin-node-grid').waitFor();
    }
    let denied=true;
    for(const path of [root+'/order/word/'+f.language,root+'/order/tip/'+f.category,root+'/order/volume/'+f.part,'/admin/series/'+f.seriesB+'/order/chapter/'+f.part,root+'/order/chapter/'+randomUUID()]){
      await page.goto(base+path);await page.locator('main [role=alert]').filter({hasText:'見つかりません'}).waitFor();
      denied&&=await page.locator('.order-list,.order-save').count()===0;
    }
    await anon.goto(base+root+'/order/chapter/'+f.part);await anon.waitForURL(u=>u.pathname==='/login');
    await anon.getByRole('link',{name:'Discordでログイン'}).waitFor();
    const authProtected=await anon.locator('.order-list,.order-save').count()===0&&!(await anon.locator('main').innerText()).includes(before.find(n=>n.id===f.chapter).draft.title)&&(await anonymous.request.get(base+'/api/admin/nodes')).status()===401;
    await page.goto(base+'/admin/series/'+f.seriesA+'/edit');await page.locator('.studio-editor input[data-field="title"]').first().waitFor();
    const legacyLink=await page.locator('main a[href^="/studio/order"]').count();
    const oldAuthor=await page.goto(base+'/studio/order?series='+f.seriesA),oldAnon=await anon.goto(base+'/studio/order');
    const stable=ns=>JSON.stringify([...ns].sort((a,b)=>a.id.localeCompare(b.id)));
    const out={'出力.旧経路廃止':legacyLink===0&&oldAuthor.status()===404&&oldAnon.status()===404,'出力.正規所属限定':scoped,'出力.正規往復':roundtrip,'出力.不正経路拒否':denied,'出力.匿名保護':authProtected,'出力.閲覧時変更なし':stable(before)===stable(await read())};
    console.log('order route observed',JSON.stringify(out));return out;
  }finally{await browser.close();}
}
