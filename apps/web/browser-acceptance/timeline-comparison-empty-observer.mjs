import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openFixture} from '../tests/generated/reader-contract-driver.mjs';
export async function observeTimelineComparisonEmpty(condition){
 const {base,browser,create,get,publish,request,ready}=await openFixture();
 const tag='timeline-empty-'+randomUUID().slice(0,8),title=k=>tag+'-'+k;
 const records=[];
 try{
  const root=await create('series',null,title('series')),none=await create('series',null,title('no-period')),onlyEmpty=await create('series',null,title('only-empty'));
  const empty=await create('periodization',root,title('empty'),'',{relativeYears:'0'});
  const undated=await create('periodization',root,title('undated'),'',{relativeYears:'12'});
  const unplaced=await create('event',undated,title('unplaced'),title('overview'),{});
  const dated=await create('periodization',root,title('dated'),'',{relativeYears:'0'});
  const zero=await create('event',dated,title('zero'),title('zero-overview'),{year:'0'});
  const hidden=await create('periodization',root,title('PRIVATE'),'',{relativeYears:'0'});
  const hiddenEvent=await create('event',hidden,title('PRIVATE-event'),title('PRIVATE-body'),{year:'-100'});
  const future=await create('periodization',root,title('FUTURE'),'',{relativeYears:'0'});
  const futureEvent=await create('event',future,title('FUTURE-event'),'',{year:'10'});
  const emptyRoot=await create('periodization',onlyEmpty,title('empty-root'),'',{relativeYears:'0'});
  const emptySecond=await create('periodization',onlyEmpty,title('empty-second'),'',{relativeYears:'12'});
  for(const id of [root,none,onlyEmpty,empty,undated,unplaced,dated,zero,hiddenEvent,emptyRoot,emptySecond,future,futureEvent])await publish(id);
  const pending=await get(future);
  await request('POST','/api/admin/nodes/'+future+'/visibility',{expectedRevision:pending.revision,isPublic:true,publicSince:Date.now()+86400000});
  const scheduled=await get(future);
  assert.ok(scheduled.publicSince>Date.now(),'fixture requires future publication');
  const path='/series/'+root+'/timeline',periodPath=id=>path+'/periods/'+id,eventPath=(p,id)=>periodPath(p)+'/events/'+id;
  for(const [locale,width] of [['ja',320],['en',1280]]){
   const context=await browser.newContext({locale:locale==='ja'?'ja-JP':'en-US',viewport:{width,height:844}});
   await context.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
   const page=await context.newPage(),main=page.locator('main'),table=main.locator('.timeline-comparison');
   const ja=locale==='ja',noPeriods=ja?'現在公開中の年代区分はありません。':'There are no published periods.';
   const noEvents=ja?'選択した年代区分に公開中の出来事はありません。':'There are no published events in the selected periods.';
   const noComparable=ja?'年数が設定された出来事はありません。':'There are no events with a specified year.';
   const status=msg=>main.locator('[role=status]').filter({hasText:msg});
   const link=id=>main.locator('a[href="'+periodPath(id)+'"]');
   async function snapshot() {
     const texts = [];
     if (await main.getByText(noPeriods,{exact:true}).isVisible()) texts.push('区分なし');
     if (await status(noEvents).isVisible()) texts.push('出来事なし');
     if (await status(noComparable).isVisible()) texts.push('年なし');
     if (await table.locator('tbody th[scope=row]').filter({hasText:/^0$/}).isVisible()) texts.push('年あり');
     if (await main.locator('[role=alert]').isVisible()) texts.push('取得失敗');
     assert.equal(texts.length,1,JSON.stringify(texts));
     return {'出力.表':await table.isVisible(), '出力.状態表示':texts[0],
       '出力.再試行可':await main.locator('[role=alert] button').isVisible()};
   }
   const emptyRow=async n=>await table.locator('thead th').count()===n+1&&await table.locator('tbody tr.timeline-empty-row').count()===1&&await table.locator('tbody tr.timeline-empty-row th').innerText()===''&&await table.locator('tbody tr.timeline-empty-row td').count()===n&&await table.locator('tbody tr.timeline-empty-row a').count()===0;
   await page.goto(base+'/series/'+none+'/timeline');await ready(page);await main.getByText(noPeriods,{exact:true}).waitFor();
   const noPeriod=await table.count()===0&&await main.locator('.period-filter').count()===0;
   if (condition === '公開区分なし') { assert.ok(noPeriod); return await snapshot(); }
   await page.goto(base+'/series/'+onlyEmpty+'/timeline');await ready(page);await status(noEvents).waitFor();
   const allEmpty=await emptyRow(2)&&await main.locator('.timeline-unplaced').count()===0;
   if (condition === '公開出来事なし') { assert.ok(allEmpty); return await snapshot(); }
   await page.goto(base+path);await ready(page);await table.locator('tbody th[scope=row]').filter({hasText:/^0$/}).waitFor();
   const choice=id=>main.locator('.period-options input[value="'+id+'"]'),all=main.locator('.period-filter-actions input[type=checkbox]');
   const readDated=async()=>JSON.stringify(await table.locator('tbody th[scope=row]').allTextContents())==='["0"]'&&await table.locator('thead th a').count()===3&&await table.locator('a[href="'+eventPath(dated,zero)+'"]').count()===1;
   const initial=await readDated(),privacyBefore=!(await main.innerText()).includes(title('PRIVATE'))&&!(await main.innerText()).includes(title('FUTURE'))&&await choice(hidden).count()===0&&await choice(future).count()===0;
   await all.uncheck();const noSelection=await readDated()&&await main.locator('.period-options input:checked').count()===0;
   if (condition === '全指定を解除') { assert.ok(noSelection && privacyBefore); return await snapshot(); }
   await choice(undated).check();await main.locator('.timeline-unplaced a[href="'+eventPath(undated,unplaced)+'"]').waitFor();
   const unplacedState=await emptyRow(1)&&await status(noComparable).count()===1&&await status(noEvents).count()===0;
   const unplacedContent=(await main.locator('.timeline-unplaced').innerText()).includes(title('overview'))&&await main.locator('.timeline-unplaced .event-year').count()===0;
   const unplacedLink=await link(undated).count()===1&&await link(empty).count()===0;
   if (condition === '年未設定のみ') { assert.ok(unplacedState && unplacedLink && unplacedContent); return await snapshot(); }
   await choice(undated).uncheck();await choice(empty).check();await status(noEvents).waitFor();
   const emptyState=await emptyRow(1)&&await status(noEvents).count()===1&&await status(noComparable).count()===0&&await main.locator('.timeline-unplaced').count()===0;
   const emptyLink=await link(empty).count()===1&&await link(undated).count()===0;
   if (condition === '空の区分を選ぶ') { assert.ok(emptyState && emptyLink); return await snapshot(); }
   await all.check();await table.locator('tbody th[scope=row]').filter({hasText:/^0$/}).waitFor();
   const restored=await readDated(),privacyAfter=!(await main.innerText()).includes(title('PRIVATE'))&&!(await main.innerText()).includes(title('FUTURE'))&&(await context.request.get(base+'/api/public/items/'+hiddenEvent)).status()===404&&(await context.request.get(base+'/api/public/items/'+futureEvent)).status()===404;
   const api='**/api/public/series/'+root+'/screen/timeline/'+root;
   await page.route(api,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"test failure"}'}));
   await page.goto(base+'/series/'+root);await ready(page);
   await main.locator('a[href="'+path+'"]').first().click();
   await main.locator('[role=alert]').waitFor();
   const failed=await table.count()===0&&await status(noEvents).count()===0&&await status(noComparable).count()===0;
   if (condition === '通信失敗') { assert.ok(failed); return await snapshot(); }
   await page.unroute(api);
   await main.locator('[role=alert] button').click();
   await table.locator('tbody th[scope=row]').filter({hasText:/^0$/}).waitFor();
   const retry=await readDated();
   if (condition === '再取得成功') { assert.ok(retry && restored && privacyAfter); return await snapshot(); }
   records.push({locale,width,noPeriod,allEmpty,noSelection,unplacedState,unplacedContent,unplacedLink,emptyState,emptyLink,initial,restored,privacyBefore,privacyAfter,failed,retry});
   await context.close();
  }
  const result={'出力.全公開区分に出来事なし':records.every(r=>r.allEmpty),'出力.公開出来事なし':records.every(r=>r.emptyState),'出力.未配置のみの区別':records.every(r=>r.unplacedState),'出力.区分リンク維持':records.every(r=>r.unplacedContent&&r.unplacedLink&&r.emptyLink),'出力.共通年0と選択復帰':records.every(r=>r.initial&&r.restored),'出力.区分なしと全個別未選択の区別':records.every(r=>r.noPeriod&&r.noSelection),'出力.取得失敗と空状態の区別':records.every(r=>r.failed&&r.retry),'出力.公開境界維持':records.every(r=>r.privacyBefore&&r.privacyAfter)};
  console.log('timeline comparison empty observed '+JSON.stringify(result));console.log('timeline comparison empty evidence '+JSON.stringify(records));return result;
 }finally{await browser.close();}
}
