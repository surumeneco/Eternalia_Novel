/** A-IA05/E16: inline grid controls exclusively; real disposable HTTP/DB/browser. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { selectSiblings, orderTitles, orderApply, gridPath } from './inline-order.mjs';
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
    const scopes=[['series',null],['volume',f.seriesA],['part',f.volume],['chapter',f.part],['category',f.seriesA],['tipSection',f.tip],['language',f.seriesA],['grammar',f.language],['periodization',f.seriesA],['event',f.period]];
    let scoped=true, roundtrip=true, denied=true;
    const retired=[];
    for(const [kind,parent] of scopes){
      const grid=gridPath(f.seriesA,kind,parent);
      const response=await page.goto(base+grid);assert.equal(response.status(),200);
      if(kind==='tipSection')await page.locator('.tip-section-list .child-name').first().waitFor();
      else await selectSiblings(page,parent);
      const expected=before.filter(n=>n.kind===kind&&n.parentId===parent).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)).map(n=>n.draft.title);
      const titles=orderTitles(page);
      scoped&&=JSON.stringify(await titles.allInnerTexts())===JSON.stringify(expected);
      if(kind==='tipSection'){
        const moves=page.locator('.tip-section-list .adjacent-order-actions button');
        assert.equal(await moves.count(),expected.length*2);
        assert.ok(await moves.first().isDisabled()&&await moves.last().isDisabled());
        if(expected.length>1){
          await moves.nth(1).click();
          await page.locator('dialog[open]').getByRole('button',{name:'キャンセル'}).click();
        }
        roundtrip&&=new URL(page.url()).pathname===grid&&JSON.stringify(await titles.allInnerTexts())===JSON.stringify(expected);
        retired.push(root+'/order/'+kind+'/'+parent);
        continue;
      }
      const search=page.locator('.grid-filters input[type=search]');
      const unique=expected.find(name=>expected.filter(s=>s.toLowerCase().includes(name.toLowerCase())).length===1);
      if(expected.length>1&&unique){
        await search.fill(unique);
        assert.deepEqual(await titles.allInnerTexts(),[unique],kind);
        assert.equal(await page.locator('.adjacent-order-actions button:enabled, .grid-tools button, main a[href$="/order"], main a[href*="/order/"]').count(),0,kind);
      }
      await search.fill(randomUUID());
      assert.equal(await page.locator('.adjacent-order-actions, .grid-tools button, main a[href$="/order"], main a[href*="/order/"]').count(),0);
      await search.fill('');
      const buttons=page.locator('.adjacent-order-actions button');
      assert.equal(await buttons.count(),2*expected.length,kind);
      assert.ok(await buttons.first().isDisabled()&&await buttons.last().isDisabled(),kind);
      if(expected.length>1){
        await buttons.nth(1).click();await orderApply(page).waitFor();
        assert.deepEqual(await titles.allInnerTexts(),[expected[1],expected[0],...expected.slice(2)],kind);
        await page.getByRole('button',{name:'変更を取り消す',exact:true}).click();
        await orderApply(page).waitFor({state:'hidden'});
      }
      roundtrip&&=new URL(page.url()).pathname===grid&&JSON.stringify(await titles.allInnerTexts())===JSON.stringify(expected);
      retired.push(parent===null?'/admin/series/order':root+'/order/'+kind+'/'+parent);
    }
    for(const path of [...retired,root+'/order/word/'+f.language,root+'/order/tip/'+f.category,root+'/order/volume/'+f.part,'/admin/series/'+f.seriesB+'/order/chapter/'+f.part,root+'/order/chapter/'+randomUUID()]){
      const response=await page.goto(base+path);
      denied&&=response.status()===404&&await page.locator('.order-list,.order-save,.admin-node-grid').count()===0;
    }
    for(const path of ['/admin/series',root+'/stories/chapters','/admin/series/order',root+'/order/chapter/'+f.part]){
      const response=await anon.goto(base+path);
      if(response.status()===404)assert.ok(retired.includes(path),path);
      else{
        await anon.waitForURL(u=>u.pathname==='/login');
        await anon.getByRole('link',{name:'Discordでログイン'}).waitFor();
      }
      assert.equal(await anon.locator('.order-list,.order-save,.admin-node-grid').count(),0);
      assert.ok(!(await anon.locator('body').innerText()).includes(before.find(n=>n.id===f.chapter).draft.title));
    }
    const authProtected=(await anonymous.request.get(base+'/api/admin/order?kind=series')).status()===401&&(await anonymous.request.get(base+'/api/admin/nodes')).status()===401;
    await page.goto(base+'/admin/series/'+f.seriesA+'/edit');await page.locator('.studio-editor input[data-field="title"]').first().waitFor();
    const legacyLink=await page.locator('main a[href^="/studio/order"], main a[href*="/order/"], main a[href$="/order"]').count();
    const oldAuthor=await page.goto(base+'/studio/order?series='+f.seriesA),oldAnon=await anon.goto(base+'/studio/order');
    const stable=ns=>JSON.stringify([...ns].sort((a,b)=>a.id.localeCompare(b.id)));
    const out={'出力.旧経路廃止':legacyLink===0&&oldAuthor.status()===404&&oldAnon.status()===404,'出力.正規所属限定':scoped,'出力.正規往復':roundtrip,'出力.不正経路拒否':denied,'出力.匿名保護':authProtected,'出力.閲覧時変更なし':stable(before)===stable(await read())};
    console.log('order route observed',JSON.stringify(out));return out;
  }finally{await browser.close();}
}
