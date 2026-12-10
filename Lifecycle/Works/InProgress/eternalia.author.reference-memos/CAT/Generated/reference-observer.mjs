/** Actual author editor and series-scoped reference API. Only the selected read fault/delay is injected. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeReferences(condition){
 const {base,browser,author,create,request,ready}=await openFixture(),mark='reference-'+randomUUID();
 try{
  const a=await create('series',null,mark+'-A'),b=await create('series',null,mark+'-B');
  const ca=await create('category',a,mark+'-cat-A'),cb=await create('category',b,mark+'-cat-B');
  const ta=await create('tip',ca,mark+'-editor-A','original A'),tb=await create('tip',cb,mark+'-editor-B','original B');
  const ownTip=await create('tip',ca,mark+'-own-setting','own material');
  const ma=await request('POST','/api/admin/series/'+a+'/memos',{title:mark+'-own-memo',body:mark+' shared body',tags:[]}),mb=await request('POST','/api/admin/series/'+b+'/memos',{title:mark+'-foreign-memo',body:mark+' shared body',tags:[]});
  const path=(series,id)=>'/admin/series/'+series+'/settings/tips/'+id+'/edit',refRoot=series=>'/api/admin/series/'+series+'/references',page=await author.newPage(),errors=[],requests=[],writes=[];
  const snapshot=async()=>({nodes:(await request('GET','/api/admin/nodes')).sort((x,y)=>x.id.localeCompare(y.id)),a:await request('GET','/api/admin/series/'+a+'/memos'),b:await request('GET','/api/admin/series/'+b+'/memos')});
  const before=await snapshot();
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{const u=new URL(r.url());if(u.origin!==base||!u.pathname.startsWith('/api/admin/'))return;if(!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+u.pathname);if(u.pathname.includes('/references'))requests.push({path:u.pathname,kind:u.searchParams.get('kind'),q:u.searchParams.get('q'),exclude:u.searchParams.get('excludeId'),method:r.method()})});
  let release,delayed=false,faults=0;
  if(condition==='所属変更時の古い応答除外')await page.route(u=>u.pathname===refRoot(a)&&u.searchParams.get('kind')==='memo',async route=>{const original=await route.fetch();delayed=true;await new Promise(resolve=>release=resolve);await route.fulfill({response:original}).catch(()=>{});});
  if(condition==='取得失敗と再試行')await page.route(u=>u.pathname===refRoot(a)&&u.searchParams.get('kind')==='memo',async route=>{if(faults++===0)await route.fulfill({status:503,json:{message:'injected reference failure'}});else await route.continue()});
  await page.goto(base+path(a,ta));await ready(page);const panel=page.locator('.author-reference'),form=page.locator('.admin-editor-page .studio-editor > form');await panel.waitFor();const original=form.locator('textarea[maxlength="100000"]').first();
  const filter=panel.locator('select'),search=panel.locator('input[type="search"]'),own=panel.getByRole('button').filter({hasText:ma.title}),foreign=panel.getByRole('button').filter({hasText:mb.title});
  let display=false,held=false;
  if(condition==='所属変更時の古い応答除外'){
   await page.waitForFunction(()=>Boolean(document.querySelector('.author-reference')));for(let i=0;i<100&&!delayed;i++)await new Promise(resolve=>setTimeout(resolve,25));assert.ok(delayed,'old series response held');
   held=await original.inputValue()==='original A'&&writes.length===0;
   await page.evaluate(p=>document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(p),path(b,tb));await page.waitForURL(u=>u.pathname===path(b,tb));await foreign.waitFor();
   release();await page.waitForFunction(title=>[...document.querySelectorAll('.reference-list button')].some(e=>e.textContent.includes(title)),mb.title);
   await foreign.click();await panel.locator('.reference-detail').waitFor();
   display=await own.count()===0&&await foreign.count()===1&&(await panel.locator('.reference-body').innerText())===mb.body;
   held&&=await original.inputValue()==='original B';
  }else{
   await original.fill('unsaved altered');
   if(condition==='取得失敗と再試行'){
    const error=panel.getByRole('alert').filter({hasText:'メモを取得できませんでした。'});await error.waitFor();await error.getByRole('button',{name:'再試行',exact:true}).click();await own.waitFor();display=await error.count()===0&&faults===2;
   }else{
    await filter.selectOption('memo');await search.fill(mark+' shared body');await own.waitFor();await own.click();await panel.locator('.reference-detail').waitFor();
    display=(await panel.locator('.reference-body').innerText())===ma.body&&await panel.getByText('作者専用の保存済みメモ（非公開）',{exact:true}).count()===1&&await foreign.count()===0;
    if(condition==='私的メモ参照'){await filter.selectOption('all');await search.fill(mark+'-own-setting');await panel.getByRole('button').filter({hasText:mark+'-own-setting'}).waitFor();display&&=await panel.getByRole('button').filter({hasText:mark+'-own-setting'}).count()===1;}
   }
   held=await original.inputValue()==='unsaved altered';
  }
  const scopes=condition==='所属変更時の古い応答除外'?[a,b]:[a];
  const readOk=requests.length>0&&requests.every(r=>r.method==='GET'&&scopes.some(id=>r.path===refRoot(id)||r.path.startsWith(refRoot(id)+'/')))&&requests.some(r=>r.path===refRoot(a)&&r.kind==='memo')&&(condition!=='所属変更時の古い応答除外'||requests.some(r=>r.path===refRoot(b)&&r.kind==='memo'));
  const result={'出力.資料表示一致':display,'出力.読取と入力保持':held&&readOk&&writes.length===0&&equal(await snapshot(),before)};console.log('REFERENCE_MEMOS',JSON.stringify({condition,result,requests,writes}));assert.deepEqual(errors,[]);return result;
 }finally{await browser.close()}
}
