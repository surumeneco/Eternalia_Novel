import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observeAdminGridContext(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const root='/admin/series/'+f.seriesA, other='/admin/series/'+f.seriesB;
  const browser=await chromium.launch({headless:true});
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  try{
    const context=await browser.newContext({locale:'ja-JP',viewport:{width:320,height:844}});
    await context.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const response=await context.request.get(base+'/api/admin/nodes');
    assert.equal(response.status(),200);
    const nodes=await response.json(), byId=new Map(nodes.map(n=>[n.id,n]));
    const title=byId.get(f.seriesA).draft.title, otherTitle=byId.get(f.seriesB).draft.title;
    const page=await context.newPage();
    const top=[['ホーム','/'],['管理ホーム','/admin']];
    const parents=[...top,['シリーズ','/admin/series'],[title,root]];
    const rows=[
      ['/admin/series','シリーズ',top,f.seriesA],
      ...[
        ['stories/volumes','編','ストーリー','stories',f.volume],
        ['stories/parts','部','ストーリー','stories',f.part],
        ['stories/chapters','章','ストーリー','stories',f.chapter],
        ['settings/categories','カテゴリ','設定集','settings',f.category],
        ['settings/tips','設定','設定集','settings',f.tip],
        ['settings/sections','設定項目','設定集','settings',f.section],
        ['dictionaries','辞書',null,null,f.language],
        ['dictionaries/words','単語','辞書','dictionaries',f.word],
        ['dictionaries/grammar','文法','辞書','dictionaries',f.grammar],
        ['timeline/periods','年代区分',null,null,f.period],
        ['timeline/events','出来事','年表','timeline/periods',f.event],
      ].map(([suffix,label,area,areaPath,node])=>[root+'/'+suffix,label,area?[...parents,[area,root+'/'+areaPath]]:parents,node]),
    ];
    const read=async()=>page.locator('main nav.topic-path li').evaluateAll(items=>items.map(li=>({
      text:li.textContent.trim(),href:li.querySelector('a')?.getAttribute('href')??null,
      current:li.querySelector('[aria-current="page"]')!==null
    })));
    const evidence=[];
    for(const [path,label,expected,node] of rows){
      // The SSR table can exist before the mounted grid refresh starts.
      // Wait for the real client-side nodes response, then the grid's settled DOM,
      // independently of whether the breadcrumb is present or correct.
      const [fresh]=await Promise.all([
        page.waitForResponse(r=>new URL(r.url()).pathname.startsWith('/api/admin/grid/')&&r.status()===200),
        page.goto(base+path+'?series='+f.seriesB),
      ]);
      await fresh.finished();
      await page.locator('main .admin-node-grid tbody th').filter({hasText:byId.get(node).draft.title}).first().waitFor();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const actual=await read(), last=actual.at(-1);
      const widths=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,nav:document.querySelector('main .topic-path')?.getBoundingClientRect().width??0}));
      evidence.push({path,actual,expected,current:last?.text===label&&last.href===null&&last.current&&actual.filter(x=>x.current).length===1,
        ancestors:eq(actual.slice(0,-1).map(x=>[x.text,x.href]),expected),
        scope:path==='/admin/series'||actual.filter(x=>x.text===title&&x.href===root).length===1&&!actual.some(x=>x.text===otherTitle||x.href?.startsWith(other)),
        width:widths.nav>0&&widths.scroll<=widths.width+1});
    }
    const chapters=root+'/stories/chapters';
    await page.route('**/api/admin/grid/**',route=>route.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503}'}));
    await page.goto(base+chapters);
    await page.locator('main .error-text[role="alert"]').waitFor();
    const failure=await read();
    const concealed=!failure.some(x=>x.text===title||x.text===otherTitle||x.href===root||x.href===other);
    await page.unroute('**/api/admin/grid/**');
    await page.locator('main .error-text[role="alert"] button').click();
    await page.locator('main .admin-node-grid tbody th').filter({hasText:byId.get(f.chapter).draft.title}).first().waitFor();
    const recovered=await read();
    const retry=eq(recovered.map(x=>[x.text,x.href]),[...parents,['ストーリー',root+'/stories'],['章',null]])&&recovered.at(-1)?.current;
    const anonymous=await browser.newContext(), ap=await anonymous.newPage();
    await ap.goto(base+chapters);
    await ap.waitForURL(url=>url.pathname==='/login');
    const anonymousProtected=!(await ap.locator('main').innerText()).includes(title)&&await ap.locator('main a[href="'+root+'"]').count()===0;
    console.log('grid context DOM',JSON.stringify({evidence,failure,recovered,anonymousProtected}));
    const result={
      '出力.現在地':evidence.every(x=>x.current)?'非リンク':evidence.some(x=>!x.actual.length)?'欠落':'不一致',
      '出力.祖先':evidence.every(x=>x.ancestors)?'正規':'不一致',
      '出力.所属':evidence.every(x=>x.scope)?'一致':'不一致',
      '出力.取得失敗時の名称':concealed?'非露出':'露出',
      '出力.再取得':retry?'復旧':'未復旧',
      '出力.匿名':anonymousProtected?'保護':'露出',
      '出力.狭幅':evidence.every(x=>x.width)?'収まる':evidence.some(x=>!x.actual.length)?'欠落':'はみ出す',
    };
    console.log('grid context observed',JSON.stringify(result));
    return result;
  }finally{await browser.close();}
}
