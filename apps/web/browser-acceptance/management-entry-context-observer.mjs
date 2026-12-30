import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observeManagementEntryContext() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.notEqual(process.env.NODE_ENV, 'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'', /^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const root='/admin/series/'+f.seriesA, other='/admin/series/'+f.seriesB;
  const browser=await chromium.launch({headless:true});
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:320,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const res=await ctx.request.get(base+'/api/admin/nodes');
    assert.equal(res.status(),200);
    const nodes=await res.json();
    const name=nodes.find(n=>n.id===f.seriesA).draft.title, otherName=nodes.find(n=>n.id===f.seriesB).draft.title;
    const page=await ctx.newPage();
    const top=[['ホーム','/'],['管理ホーム','/admin']];
    const series=[...top,['シリーズ','/admin/series'],[name,root]];
    const master=[...top,['マスタメンテ','/admin/masters']];
    const routes=[
      [root+'/stories','編',[...series,['ストーリー',root+'/stories']],root+'/stories/volumes'],
      [root+'/settings','カテゴリ',[...series,['設定集',root+'/settings']],root+'/settings/categories'],
      ['/admin/masters','マスタメンテ',top,root+'/masters/tags'],
      ['/admin/masters/classifications','区分管理',master,null],
      [root+'/masters/tags','タグ管理',series,null],
      [root+'/memos','メモ',series,null],
    ];
    const settle=async()=>{
      await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      await page.waitForLoadState('networkidle');
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    };
    const read=()=>page.locator('main nav.topic-path li').evaluateAll(items=>items.map(li=>({
      text:li.textContent.trim(),href:li.querySelector('a')?.getAttribute('href')??null,
      current:li.querySelector('[aria-current="page"]')!==null
    })));
    const evidence=[];
    for(const [path,label,parents,target] of routes){
      await page.goto(base+path+'?series='+f.seriesB);
      await page.locator('main h1').filter({hasText:label}).first().waitFor();
      await settle();
      const items=await read(),last=items.at(-1);
      const wrap=await page.locator('main nav.topic-path').evaluateAll(ns=>ns.length===1&&ns[0].scrollWidth<=ns[0].clientWidth+1);
      evidence.push({path,items,current:last?.text===label&&last.href===null&&last.current&&items.filter(x=>x.current).length===1,
        ancestors:eq(items.slice(0,-1).map(x=>[x.text,x.href]),parents),
        scope:!path.startsWith(root)||items.some(x=>x.text===name&&x.href===root)&&!items.some(x=>x.text===otherName||x.href?.startsWith(other)),
        target:target===null||await page.locator('main a[href="'+target+'"]').count()>0,wrap});
    }
    const failed=[];
    let rejectedReads=0;
    const readRoute=/\/api\/admin\/(series\/[^/]+\/context|grid\/(volume|category)\?seriesId=[^/]+)$/;
    await page.route(readRoute,r=>{
      rejectedReads++;
      return r.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503}'});
    });
    for(const suffix of ['/stories','/settings','/masters/tags','/memos']){
      const before=rejectedReads;
      await page.goto(base+root+suffix); await settle();
      const items=await read();
      failed.push({suffix,intercepted:rejectedReads-before,hidden:!items.some(x=>x.text===name||x.text===otherName||x.href===root||x.href===other)});
    }
    await page.goto(base+root+'/stories');await settle();
    const retry=page.locator('main [role="alert"] button').filter({hasText:'再試行'});
    const noAction=await page.locator('main .grid-controls').count()===0;
    await page.unroute(readRoute);
    let recovered=false;
    if(await retry.count()===1&&noAction){
      await retry.click();await page.locator('main .grid-controls').waitFor();
      await settle();
      recovered=eq((await read()).map(x=>[x.text,x.href]),[...series,['ストーリー',root+'/stories'],['編',null]]);
    }
    const anonymous=await browser.newContext(), ap=await anonymous.newPage();
    await ap.goto(base+root+'/stories');await ap.waitForURL(url=>url.pathname==='/login');
    const protectedAnonymous=!(await ap.locator('main').innerText()).includes(name)&&await ap.locator('main a[href="'+root+'"]').count()===0;
    console.log('management entry DOM',JSON.stringify({evidence,failed,noAction,recovered,protectedAnonymous}));
    const result={
      '出力.祖先':evidence.every(x=>x.ancestors&&x.target),
      '出力.現在地':evidence.every(x=>x.current),
      '出力.所属':evidence.every(x=>x.scope),
      '出力.取得失敗時の名称非露出':failed.every(x=>x.intercepted>0&&x.hidden),
      '出力.領域復旧':recovered,
      '出力.匿名保護':protectedAnonymous,
      '出力.狭幅':evidence.every(x=>x.wrap)
    };
    console.log('management entry observed',JSON.stringify(result));return result;
  } finally {await browser.close();}
}
