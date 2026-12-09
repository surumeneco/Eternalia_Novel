import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openFixture} from '../tests/generated/reader-contract-driver.mjs';
export async function observeTimelineComparisonEmpty(){
 const {base,browser,create,publish,ready}=await openFixture();
 const tag='timeline-empty-'+randomUUID().slice(0,8),title=k=>tag+'-'+k;
 const records=[];
 try{
  const root=await create('series',null,title('series')),none=await create('series',null,title('no-period'));
  const empty=await create('periodization',root,title('empty'),'',{relativeYears:'0'});
  const uncalibrated=await create('periodization',root,title('uncalibrated'));
  const unplaced=await create('event',uncalibrated,title('unplaced'),title('overview'),{year:'12'});
  const dated=await create('periodization',root,title('dated'),'',{relativeYears:'0'});
  const zero=await create('event',dated,title('zero'),title('zero-overview'),{year:'0'});
  const hidden=await create('periodization',root,title('PRIVATE'),'',{relativeYears:'0'});
  const hiddenEvent=await create('event',hidden,title('PRIVATE-event'),title('PRIVATE-body'),{year:'-100'});
  for(const id of [root,none,empty,uncalibrated,unplaced,dated,zero,hiddenEvent])await publish(id);
  const path='/series/'+root+'/timeline',periodPath=id=>path+'/periods/'+id,eventPath=(p,id)=>periodPath(p)+'/events/'+id;
  for(const [locale,width] of [['ja',320],['en',1280]]){
   const context=await browser.newContext({locale:locale==='ja'?'ja-JP':'en-US',viewport:{width,height:844}});
   await context.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
   const page=await context.newPage(),main=page.locator('main'),table=main.locator('.timeline-comparison');
   const ja=locale==='ja',noPeriods=ja?'現在公開中の年代区分はありません。':'There are no published periods.';
   const noEvents=ja?'選択した年代区分に公開中の出来事はありません。':'There are no published events in the selected periods.';
   const noComparable=ja?'共通年に換算できる出来事はありません。':'There are no events that can be converted to a common year.';
   const choose=ja?'比較する年代区分を選択してください。':'Choose periods to compare.';
   const note=ja?'同じ行の出来事は共通年が同じです。各列の小さな年数は区分内年を示します。':'Events on the same row share a common year. Each column shows the local year.';
   const status=msg=>main.locator('[role=status]').filter({hasText:msg});
   const link=id=>main.locator('a[href="'+periodPath(id)+'"]');
   const absent=async()=>await table.count()===0&&await main.locator('.timeline-scroll').count()===0&&await main.getByText(note,{exact:true}).count()===0;
   await page.goto(base+'/series/'+none+'/timeline');await ready(page);await main.getByText(noPeriods,{exact:true}).waitFor();
   const noPeriod=await table.count()===0&&await main.locator('.period-filter').count()===0;
   await page.goto(base+path);await ready(page);await table.locator('tbody th[scope=row]').filter({hasText:/^0$/}).waitFor();
   const choice=id=>main.locator('.period-filter input[value="'+id+'"]');
   const clear=main.getByRole('button',{name:ja?'選択を解除':'Clear selection'});
   const all=main.getByRole('button',{name:ja?'すべての年代区分':'All periods'});
   const readDated=async()=>await table.locator('tbody th[scope=row]').allTextContents().then(x=>JSON.stringify(x)==='["0"]')&&await table.locator('thead th a').count()===3&&await table.locator('a[href="'+eventPath(dated,zero)+'"]').count()===1&&await main.getByText(note,{exact:true}).count()===1;
   const initial=await readDated(),privacyBefore=!(await main.innerText()).includes(title('PRIVATE'))&&await choice(hidden).count()===0;
   await clear.click();await status(choose).waitFor();const noSelection=await absent()&&await main.locator('.timeline-unplaced').count()===0;
   await choice(uncalibrated).check();await main.locator('.timeline-unplaced a[href="'+eventPath(uncalibrated,unplaced)+'"]').waitFor();
   const unplacedState=await absent()&&await status(noComparable).count()===1&&await status(noEvents).count()===0;
   const unplacedContent=(await main.locator('.timeline-unplaced').innerText()).includes(title('overview'))&&(await main.locator('.timeline-unplaced .event-year').innerText()).includes('12');
   const unplacedLink=await link(uncalibrated).count()===1&&await link(empty).count()===0;
   await clear.click();await status(choose).waitFor();await choice(empty).check();await status(noEvents).waitFor();
   const emptyState=await absent()&&await status(noEvents).count()===1&&await status(noComparable).count()===0&&await main.locator('.timeline-unplaced').count()===0;
   const emptyLink=await link(empty).count()===1&&await link(uncalibrated).count()===0;
   await all.click();await table.locator('tbody th[scope=row]').filter({hasText:/^0$/}).waitFor();
   const restored=await readDated(),privacyAfter=!(await main.innerText()).includes(title('PRIVATE'))&&await choice(hidden).count()===0&&(await context.request.get(base+'/api/public/items/'+hiddenEvent)).status()===404;
   records.push({locale,width,noPeriod,noSelection,unplacedState,unplacedContent,unplacedLink,emptyState,emptyLink,initial,restored,privacyBefore,privacyAfter});
   await context.close();
  }
  const result={'出力.未換算のみの空比較':records.every(r=>r.unplacedState),'出力.公開出来事なし':records.every(r=>r.emptyState),'出力.区分リンク維持':records.every(r=>r.unplacedContent&&r.unplacedLink&&r.emptyLink),'出力.共通年0と選択復帰':records.every(r=>r.initial&&r.restored),'出力.区分なし選択なし':records.every(r=>r.noPeriod&&r.noSelection),'出力.公開境界維持':records.every(r=>r.privacyBefore&&r.privacyAfter)};
  console.log('timeline comparison empty observed '+JSON.stringify(result));console.log('timeline comparison empty evidence '+JSON.stringify(records));return result;
 }finally{await browser.close();}
}
