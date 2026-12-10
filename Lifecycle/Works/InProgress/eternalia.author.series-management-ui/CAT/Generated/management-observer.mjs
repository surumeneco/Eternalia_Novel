/** Actual series management navigation and scoped memo/tag mutations. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeManagement(condition){
 const {base,f,browser,author,request,ready}=await openFixture();
 const mark='management-'+randomUUID(),root='/admin/series/'+f.seriesA,api='/api'+root,foreignApi='/api/admin/series/'+f.seriesB;
 try{
  const own=await request('POST',api+'/masters/tags',{group:'Scope',name:mark+'-own',order:0});
  const foreign=await request('POST',foreignApi+'/masters/tags',{group:'Scope',name:mark+'-foreign',order:0});
  const memo=await request('POST',api+'/memos',{title:mark+'-memo',body:'original',tags:[own.id]});
  const foreignMemo=await request('POST',foreignApi+'/memos',{title:mark+'-foreign-memo',body:'foreign',tags:[foreign.id]});
  const page=await author.newPage();await page.setViewportSize({width:390,height:844});
  const writes=[],reads=[],errors=[];page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{const u=new URL(r.url());if(u.origin!==base||!u.pathname.startsWith('/api/admin/'))return;if(r.method()==='GET')reads.push(u.pathname);else if(!['HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method(),body:r.postDataJSON()})});
  await page.goto(base+root);await ready(page);
  let display=false,actions=false;
  const tagLink=page.locator('main a[href="'+root+'/masters/tags"]'),memoLink=page.locator('main a[href="'+root+'/memos"]');
  await tagLink.waitFor();await memoLink.waitFor();
  if(condition==='シリーズ管理導線'){
   display=await tagLink.count()===1&&await memoLink.count()===1;
   await memoLink.click();await page.waitForURL(u=>u.pathname===root+'/memos');await page.locator('.memo-grid').waitFor();
   await page.goto(base+root);await ready(page);await tagLink.click();await page.waitForURL(u=>u.pathname===root+'/masters/tags');await page.locator('.master-table').waitFor();
   actions=writes.length===0;
  }else if(condition==='メモの所属保存削除'){
   await memoLink.click();await page.waitForURL(u=>u.pathname===root+'/memos');await page.locator('.memo-grid').waitFor();
   const button=page.locator('.memo-list button').filter({hasText:mark+'-memo'});await button.waitFor();
   display=await button.count()===1&&await page.locator('.memo-list button').filter({hasText:mark+'-foreign-memo'}).count()===0;
   await button.click();const editor=page.locator('.memo-editor');await editor.locator('textarea').fill('Updated own text');
   const saved=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname===api+'/memos/'+memo.id);
   await editor.getByRole('button',{name:'保存',exact:true}).click();assert.ok((await saved).ok());await page.getByText('メモを保存しました。',{exact:true}).waitFor();
   const stored=await request('GET',api+'/memos/'+memo.id);assert.equal(stored.body,'Updated own text');assert.deepEqual(stored.tags,[own.id]);
   const del=editor.getByRole('button',{name:'メモを削除',exact:true});await del.click();const dialog=page.locator('dialog.eternalia-dialog[open]');await dialog.waitFor();const titleHeld=(await dialog.innerText()).includes(mark+'-memo');await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});const held=await editor.locator('textarea').inputValue()==='Updated own text';
   await del.click();await dialog.waitFor();await dialog.getByRole('button',{name:'実行',exact:true}).click();await page.getByText('メモを削除しました。',{exact:true}).waitFor();
   const removed=await author.request.get(base+api+'/memos/'+memo.id);
   actions=held&&titleHeld&&removed.status()===404&&equal(await request('GET',foreignApi+'/memos/'+foreignMemo.id),foreignMemo)&&writes.length===2&&writes[0].method==='PATCH'&&writes[0].path===api+'/memos/'+memo.id&&writes[0].body.expectedRevision===memo.revision&&writes[1].method==='DELETE'&&writes[1].path===api+'/memos/'+memo.id&&writes[1].body.expectedRevision===stored.revision;
  }else{
   assert.equal(condition,'タグマスタの所属管理');
   await tagLink.click();await page.waitForURL(u=>u.pathname===root+'/masters/tags');await page.locator('.master-table').waitFor();
   const values=()=>page.locator('.master-table input[aria-label="名称"]').evaluateAll(xs=>xs.map(x=>x.value));
   await page.waitForFunction(name=>[...document.querySelectorAll('.master-table input[aria-label="名称"]')].some(x=>x.value===name),own.name);
   display=(await values()).includes(own.name)&&!(await values()).includes(foreign.name);
   await page.getByRole('textbox',{name:'新規タググループ'}).fill('Scope');await page.getByRole('textbox',{name:'新規名称'}).fill(mark+'-new');
   await page.getByRole('button',{name:'追加',exact:true}).click();await page.getByText('項目を追加しました。',{exact:true}).waitFor();
   const tags=await request('GET',api+'/masters/tags'),other=await request('GET',foreignApi+'/masters/tags');
   actions=tags.some(t=>t.name===mark+'-new'&&t.seriesId===f.seriesA)&&!other.some(t=>t.name===mark+'-new')&&writes.length===1&&writes[0].method==='POST'&&writes[0].path===api+'/masters/tags'&&writes[0].body.name===mark+'-new';
  }
  actions&&=!reads.some(p=>p.startsWith(foreignApi)||p==='/api/admin/memos'||p==='/api/admin/masters/tags');
  assert.deepEqual(errors,[]);
  const output={'出力.管理表示一致':display,'出力.所属操作一致':actions};console.log('SERIES_MANAGEMENT '+JSON.stringify({condition,output,reads,writes}));return output;
 }finally{await browser.close()}
}
