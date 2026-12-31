import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {openFixture} from '../tests/generated/reader-contract-driver.mjs';
import {adminEditorUrl} from './admin-editor-url.mjs';
const words={ja:{manual:'下書きを保存しました。',auto:'自動保存済み',oldAuto:'章の下書きを自動保存しました（公開版は変更されません）。',save:'下書きを保存',retry:'自動保存を再試行',failed:'自動保存できませんでした。入力は保持されています。再試行してください。'},en:{manual:'Draft saved.',auto:'Autosaved',oldAuto:'Chapter draft automatically saved. The published version is unchanged.',save:'Save draft',retry:'Retry autosave',failed:'Autosave failed. Your input has been retained. Try again.'}};
export async function observeChapterSaveFeedback(){
 const {base,f,browser,anon,create,get,publish,ready}=await openFixture();const rows=[];
 try{
  for(const [locale,width] of [['ja',320],['en',1280]]){
   const p='chapter-feedback-'+randomUUID().slice(0,8),s=await create('series',null,p),v=await create('volume',s,p+'-volume'),part=await create('part',v,p+'-part'),id=await create('chapter',part,p+'-chapter','original manuscript');
   for(const n of [s,v,part,id])await publish(n);
   const initial=await (await anon.request.get(base+'/api/public/items/'+id)).json();
   const ctx=await browser.newContext({locale:locale==='ja'?'ja-JP':'en-US',viewport:{width,height:844}});
   await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'},{name:'eternalia-ui-language',value:locale,url:base}]);
   const page=await ctx.newPage(),w=words[locale];page.setDefaultTimeout(15000);
   await page.goto(await adminEditorUrl(page,base,id));const editor=page.locator('.studio-editor textarea').first();await editor.waitFor();await ready(page);
   const feedback=page.locator('.chapter-autosave'),global=page.locator('main .status-success');
   await editor.fill('manual-'+p);await page.getByRole('button',{name:w.save,exact:true}).click();await global.waitFor();
   const manual=await global.textContent(),falseAuto=(await feedback.innerText()).includes(w.oldAuto)||(await feedback.innerText()).includes(w.auto);
   const manualStored=(await get(id)).draft.body==='manual-'+p;
   await editor.fill('auto-'+p);
   await page.waitForFunction(({a,b})=>{const t=document.querySelector('.chapter-autosave')?.textContent??'';return t.includes(a)||t.includes(b);},{a:w.auto,b:w.oldAuto});
   const autoText=await feedback.innerText(),time=feedback.locator('time'),timeValue=await time.count()===1?await time.getAttribute('datetime'):null;
   const autoStored=(await get(id)).draft.body==='auto-'+p;
   const autoSingle=autoText.startsWith(w.auto)&&await global.count()===0;
   // C22 moves the draft/public distinction to the publication confirmation.
   const pub=page.locator('.publication-editor');
   assert.equal(await pub.locator('p.note').count(),0);
   const schedule=pub.getByRole('button',{name:locale==='ja'?'公開予約':'Schedule publication',exact:true});
   await schedule.waitFor();
   await pub.getByRole('button',{name:locale==='ja'?'今すぐ公開':'Publish now',exact:true}).click();
   const confirmation=page.locator('dialog.eternalia-dialog[open]');
   await confirmation.waitFor();
   const note=await confirmation.locator('#dialog-message').allTextContents();
   const explanation=locale==='ja'?note.filter(t=>t.includes('保存済みの原稿')&&t.includes('未保存の変更は含みません')).length:note.filter(t=>/draft/i.test(t)&&/unsaved edits/i.test(t)).length;
   const existingCondition=await schedule.isDisabled() && (locale==='ja'?note[0].includes('親の公開条件'): /parent visibility/i.test(note[0]));
   await confirmation.getByRole('button',{name:locale==='ja'?'キャンセル':'Cancel',exact:true}).click();
   await confirmation.waitFor({state:'hidden'});
   await page.route('**/api/admin/nodes/'+id,r=>r.request().method()==='PATCH'?r.abort('failed'):r.continue());
   await editor.fill('offline-'+p);await feedback.getByText(w.failed,{exact:false}).waitFor();
   const failCount=await page.getByText(w.failed,{exact:false}).count(),retained=await editor.inputValue()==='offline-'+p&&(await get(id)).draft.body==='auto-'+p;
   await page.unroute('**/api/admin/nodes/'+id);await feedback.getByRole('button').click();
   await page.waitForFunction(({a,b})=>{const t=document.querySelector('.chapter-autosave')?.textContent??'';return t.includes(a)||t.includes(b);},{a:w.auto,b:w.oldAuto});
   const recovered=(await get(id)).draft.body==='offline-'+p&&await page.getByText(w.failed,{exact:false}).count()===0;
   const after=await (await anon.request.get(base+'/api/public/items/'+id)).json();
   rows.push({locale,width,manual,manualStored,falseAuto,autoText,autoSingle,autoStored,timeValue,explanation,existingCondition,failCount,retained,recovered,publicUnchanged:JSON.stringify(initial.content)===JSON.stringify(after.content)});await ctx.close();
  }
  const result={'出力.手動保存単一通知':rows.every(r=>r.manual===words[r.locale].manual&&!r.falseAuto&&r.manualStored),'出力.自動保存単一通知':rows.every(r=>r.autoSingle&&r.autoStored),'出力.自動保存時刻':rows.every(r=>r.timeValue&&Number.isFinite(Date.parse(r.timeValue))),'出力.公開説明一箇所':rows.every(r=>r.explanation===1&&r.existingCondition),'出力.公開版不変':rows.every(r=>r.publicUnchanged),'出力.通信断保持復旧':rows.every(r=>r.failCount===1&&r.retained&&r.recovered)};
  console.log('chapter save feedback evidence '+JSON.stringify(rows));console.log('chapter save feedback observed '+JSON.stringify(result));return result;
 }finally{await browser.close();}
}
