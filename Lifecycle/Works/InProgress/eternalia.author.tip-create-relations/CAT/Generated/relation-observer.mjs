/** Observe the existing Confirmed create/reject/cancel projection through real UI and DB.
 * Explicit rejection uses a routed POST response before any database mutation. */
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {openFixture} from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';
export async function observeTip(mode,condition){
 const {base,browser,author,create,request,tag,get,ready}=await openFixture();
 const mark='tip-cat-'+randomUUID(),reject=condition==='作成拒否',cancel=condition==='取消';
 assert.ok(['作成','作成拒否','取消'].includes(condition));
 try{
  const series=await create('series',null,mark+'-series'),foreignSeries=await create('series',null,mark+'-foreign-series');
  const ca=await create('category',series,mark+'-A'),cb=await create('category',series,mark+'-B'),cf=await create('category',foreignSeries,mark+'-foreign-category');
  const first=await create('tip',ca,mark+'-same'),second=await create('tip',cb,mark+'-same'),third=await create('tip',cb,mark+'-third'),foreignTip=await create('tip',cf,mark+'-foreign-tip');
  const own=await tag(series,mark+'-one'),other=await tag(series,mark+'-two'),foreign=await tag(foreignSeries,mark+'-foreign-tag');
  const root='/admin/series/'+series,path=root+'/create/tip/'+ca,tagApi='/api'+root+'/masters/tags';
  const snapshot=async()=> (await request('GET','/api/admin/nodes')).sort((a,b)=>a.id.localeCompare(b.id));
  const before=await snapshot(),page=await author.newPage(),writes=[],tagReads=[],errors=[];
  await page.setViewportSize({width:390,height:844});page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{const u=new URL(r.url());if(u.origin!==base||!u.pathname.startsWith('/api/admin/'))return;
   if(r.method()==='GET'&&u.pathname.includes('/masters/tags'))tagReads.push(u.pathname);
   if(!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method(),body:r.postDataJSON()});
  });
  await page.goto(base+path);await ready(page);
  const form=page.locator('form.create-form');await form.waitFor();
  const title=form.locator('input[maxlength="150"]').first(),body=form.locator('textarea[maxlength="100000"]').first(),picker=form.locator('.tag-picker'),tags=picker.locator('select'),relations=form.locator('.related-add select'),rows=form.locator('.related-list li'),selectedTags=()=>picker.locator('.tag-list li span').allTextContents();
  const opts=sel=>sel.locator('option').evaluateAll(xs=>xs.filter(x=>x.value).map(x=>({id:x.value,label:x.textContent.trim()})));
  const optionIds=async sel=>(await opts(sel)).map(x=>x.id).sort();
  await tags.locator('option[value="'+own.id+'"]').waitFor({state:'attached'});
  await relations.locator('option[value="'+first+'"]').waitFor({state:'attached'});
  let candidate=equal(await optionIds(tags),[own.id,other.id].sort())&&equal(await optionIds(relations),[first,second,third].sort())&&!(await optionIds(tags)).includes(foreign.id)&&!(await optionIds(relations)).includes(foreignTip);
  const expectedLabels=new Map([[first,mark+'-A / '+mark+'-same'],[second,mark+'-B / '+mark+'-same'],[third,mark+'-B / '+mark+'-third']]);
  candidate&&=(await opts(relations)).every(o=>expectedLabels.get(o.id)===o.label);
  const addTag=async id=>{await tags.selectOption(id);await picker.getByRole('button',{name:'タグを追加',exact:true}).click()};
  const addRelation=async id=>{await relations.selectOption(id);await form.getByRole('button',{name:'関連に追加',exact:true}).click()};
  if(!cancel){await title.fill(mark+'-new');await body.fill('draft summary')}
  const relationMode=mode==='relations';
  let expectedTagIds=[],expectedRelationIds=[];
  if(!cancel||!relationMode){await addTag(own.id);expectedTagIds=[own.id];candidate&&=!(await optionIds(tags)).includes(own.id)}
  if(relationMode){await addRelation(first);expectedRelationIds=[first];candidate&&=!(await optionIds(relations)).includes(first)}
  const result=(input,write,leave)=>{const output={'出力.候補適合':candidate,'出力.入力保持':input,'出力.書込み適合':write,'出力.離脱適合':leave};assert.deepEqual(errors,[]);console.log('TIP_CREATE '+JSON.stringify({mode,condition,output,writes,tagReads}));return {output}};
  if(cancel){
   await form.getByRole('button',{name:'キャンセル',exact:true}).click();const dialog=page.locator('dialog.eternalia-dialog[open]');await dialog.waitFor();await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});
   const input=await title.inputValue()===''&&await body.inputValue()===''&&(relationMode?await rows.count()===1&&(await rows.first().innerText()).includes(mark+'-A'):equal(await selectedTags(),[own.name]));
   return result(input,writes.length===0&&equal(await snapshot(),before),new URL(page.url()).pathname===path&&await form.count()===1);
  }
  if(relationMode){
   await addRelation(second);await addRelation(third);
   await rows.nth(1).getByRole('button',{name:mark+'-sameを上へ',exact:true}).click();
   await rows.nth(2).getByRole('button',{name:mark+'-thirdを削除',exact:true}).click();
   expectedRelationIds=[second,first];candidate&&=equal(await optionIds(relations),[third]);
  }else{
   const managerLink=picker.getByRole('link',{name:'タグ管理',exact:true});await managerLink.scrollIntoViewIfNeeded();const y=await page.evaluate(()=>window.scrollY);
   const readsBefore=tagReads.length;await managerLink.click();
   const dialog=page.locator('dialog.tag-management-dialog[open]');await dialog.waitFor();await dialog.getByRole('textbox',{name:'新規タググループ'}).fill('reader-verification');await dialog.getByRole('textbox',{name:'新規名称'}).fill(mark+'-three');
   await dialog.getByRole('button',{name:'追加',exact:true}).click();await dialog.getByText('項目を追加しました。',{exact:true}).waitFor();
   const added=(await request('GET',tagApi)).find(x=>x.name===mark+'-three');assert.ok(added);
   let faults=0;
   if(reject)await page.route(u=>u.pathname===tagApi,async route=>{if(route.request().method()==='GET'){faults++;await route.fulfill({status:503,json:{message:'injected tag refresh failure'}})}else await route.continue()});
   await dialog.getByRole('button',{name:'編集に戻る',exact:true}).click();await dialog.waitFor({state:'hidden'});
   if(reject){await picker.getByRole('alert').waitFor();assert.ok(faults>=1)}else await tags.locator('option[value="'+added.id+'"]').waitFor({state:'attached'});
   candidate&&=equal(await optionIds(tags),(reject?[other.id]:[other.id,added.id]).sort())&&tagReads.length>=readsBefore+2&&tagReads.every(p=>p===tagApi)&&Math.abs(await page.evaluate(()=>window.scrollY)-y)<=2&&equal(await selectedTags(),[own.name]);
   candidate&&=equal(await snapshot(),before);
   await addTag(reject?other.id:added.id);expectedTagIds=[own.id,reject?other.id:added.id];
  }
  const expectedTagNames=await request('GET',tagApi);
  const input=await title.inputValue()===mark+'-new'&&await body.inputValue()==='draft summary'&&equal(await selectedTags(),expectedTagIds.map(id=>expectedTagNames.find(t=>t.id===id).name))&&(!relationMode||(await rows.nth(0).innerText()).includes(mark+'-B')&&(await rows.nth(1).innerText()).includes(mark+'-A'));
  const nodeWrites=()=>writes.filter(w=>w.path.startsWith('/api/admin/nodes'));
  assert.equal(nodeWrites().length,0);
  if(reject)await page.route(u=>u.pathname==='/api/admin/nodes',async route=>{if(route.request().method()==='POST')await route.fulfill({status:400,json:{message:'injected explicit creation rejection'}});else await route.continue()});
  const reply=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/admin/nodes');
  await form.getByRole('button',{name:'作成',exact:true}).click();const response=await reply;
  let leave=false,storedOk=false;
  if(reject){
   assert.equal(response.status(),400);await page.getByRole('alert').filter({hasText:/保存できません|入力|処理できません|失敗/}).first().waitFor();
   leave=new URL(page.url()).pathname===path&&await title.inputValue()===mark+'-new'&&await body.inputValue()==='draft summary'&&equal(await selectedTags(),expectedTagIds.map(id=>expectedTagNames.find(t=>t.id===id).name))&&(!relationMode||(await rows.nth(0).innerText()).includes(mark+'-B')&&(await rows.nth(1).innerText()).includes(mark+'-A'));
   storedOk=equal(await snapshot(),before);
  }else{
   assert.equal(response.status(),201);const id=(await response.json()).id;
   await page.waitForURL(u=>u.pathname===root+'/settings/tips/'+id+'/edit');await page.getByRole('heading',{name:'設定：'+mark+'-new',exact:true}).waitFor();
   const saved=await get(id);storedOk=saved.parentId===ca&&saved.draft.title===mark+'-new'&&saved.draft.body==='draft summary'&&saved.published===null&&equal(JSON.parse(saved.draft.details.tagIds??'[]'),expectedTagIds)&&equal(JSON.parse(saved.draft.details.relatedTipIds??'[]'),expectedRelationIds)&&equal((await snapshot()).filter(n=>n.id!==id),before);
   leave=true;
  }
  const w=nodeWrites()[0];
  const write=nodeWrites().length===1&&w.method==='POST'&&w.path==='/api/admin/nodes'&&w.body.kind==='tip'&&w.body.parentId===ca&&w.body.isPublic!==true&&w.body.content.title===mark+'-new'&&w.body.content.body==='draft summary'&&equal(JSON.parse(w.body.content.details.tagIds??'[]'),expectedTagIds)&&equal(JSON.parse(w.body.content.details.relatedTipIds??'[]'),expectedRelationIds)&&storedOk;
  return result(input,write,leave);
 }finally{await browser.close()}
}

export const observeRelations=condition=>observeTip('relations',condition);
