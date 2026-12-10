/** Create, cancel and reopen the real canonical forms; inspect actual POST and persisted text. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeProse(){
 const {base,browser,author,create,get,request,ready}=await openFixture(),mark='prose-'+randomUUID();
 try{
  const series=await create('series',null,mark+'-world','系列本文'),volume=await create('volume',series,mark+'-arc','編本文'),part=await create('part',volume,mark+'-part','部本文'),language=await create('language',series,mark+'-language'),grammar=await create('grammar',language,mark+'-grammar','文法本文');
  const root='/admin/series/'+series,page=await author.newPage(),results={},errors=[],writes=[];await page.setViewportSize({width:390,height:844});
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(new URL(r.url()).origin===base&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({method:r.method(),path:new URL(r.url()).pathname,body:r.postDataJSON()})});
  const snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id));
  for(const [kind,parent,id,label,key,group,original] of [['series',null,series,'概要','系列概要',null,'系列本文'],['volume',series,volume,'概要','編概要','stories/volumes','編本文'],['part',volume,part,'あらすじ','部梗概','stories/parts','部本文'],['grammar',language,grammar,'解説','文法解説','dictionaries/grammar','文法本文']]){
   const input='初期文章\n｜親文字《読み》',path=kind==='series'?'/admin/series/create':root+'/create/'+kind+'/'+parent,before=await snapshot(),writeCount=writes.length;
   await page.goto(base+path);await ready(page);const form=page.locator('form.create-form');await form.waitFor();
   const field=form.getByLabel(label,{exact:true});await field.fill(input);await form.getByRole('button',{name:'キャンセル',exact:true}).click();
   const dialog=page.locator('dialog.eternalia-dialog[open]');await dialog.waitFor();await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});
   const held=await field.inputValue()===input&&writes.length===writeCount&&equal(await snapshot(),before)&&new URL(page.url()).pathname===path;
   const title=mark+'-new-'+kind;await form.locator('input[maxlength="150"]').fill(title);
   const reply=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/admin/nodes');
   await form.getByRole('button',{name:'作成',exact:true}).click();const response=await reply;assert.equal(response.status(),201,await response.text());const newId=(await response.json()).id;
   const editPath=kind==='series'?'/admin/series/'+newId+'/edit':root+'/'+group+'/'+newId+'/edit';
   await page.waitForURL(u=>u.pathname===editPath);await page.locator('.admin-editor-page .studio-editor > form').waitFor();
   const saved=await get(newId),w=writes.at(-1),savedOk=writes.length===writeCount+1&&w.method==='POST'&&w.path==='/api/admin/nodes'&&w.body.kind===kind&&w.body.parentId===parent&&w.body.content.body===input&&saved.parentId===parent&&saved.draft.body===input&&saved.published===null&&equal((await snapshot()).filter(x=>x.id!==newId),before);
   const reopen=await page.locator('.admin-editor-page .studio-editor > form').getByLabel(label,{exact:true}).inputValue()===input;
   await page.goto(base+(kind==='series'?root+'/edit':root+'/'+group+'/'+id+'/edit'));await ready(page);const edit=page.locator('.admin-editor-page .studio-editor > form');await edit.waitFor();
   results['出力.'+key]=held&&savedOk&&reopen&&await edit.getByLabel(label,{exact:true}).inputValue()===original&&writes.length===writeCount+1;
  }
  console.log('INITIAL_PROSE',JSON.stringify(results));assert.deepEqual(errors,[]);return results;
 }finally{await browser.close()}
}
