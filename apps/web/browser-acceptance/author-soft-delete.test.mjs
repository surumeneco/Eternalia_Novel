import { adminEditorUrl } from './admin-editor-url.mjs';
/** AC-76 disposable-DB author/anonymous Chromium acceptance. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
test('AC-76: nonpublic leaf soft-delete, dependent refusal and reader privacy', {timeout:90_000},async()=>{
 assert.ok(base?.startsWith('http://127.0.0.1:'));
 const browser=await chromium.launch({headless:true});
 try {
  const author=await browser.newContext();
  await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const anon=await browser.newContext();
  const prefix=fixture.prefix+'-soft-delete';
  async function create(kind,parentId,name){
   const r=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},
    data:{kind,parentId,content:{title:prefix+'-'+name,body:'本文-'+name,details:{}}}});
   assert.equal(r.status(),201,await r.text());return(await r.json()).id;
  }
  const nodes=async()=>(await(await author.request.get(base+'/api/admin/nodes')).json());
  const revision=async(id)=>(await nodes()).find(n=>n.id===id)?.revision;
  async function publish(id){
   const r=await author.request.post(base+'/api/admin/nodes/'+id+'/publish',{headers:{Origin:base},
    data:{expectedRevision:await revision(id)}});
   assert.equal(r.status(),200,await r.text());
  }
  async function visibility(id,value){
   const r=await author.request.post(base+'/api/admin/nodes/'+id+'/visibility',{headers:{Origin:base},
    data:{expectedRevision:await revision(id),isPublic:value,publicSince:null}});
   assert.equal(r.status(),200,await r.text());
  }
  const series=await create('series',null,'series');
  const category=await create('category',series,'category');
  const tip=await create('tip',category,'leaf');
  for(const id of [series,category,tip])await publish(id);
  const pre=await anon.request.get(base+'/api/public/items/'+tip);
  assert.equal(pre.status(),200);
  // Deleting published-visible content is forbidden even for the author.
  let response=await author.request.post(base+'/api/admin/nodes/'+tip+'/soft-delete',{headers:{Origin:base},
   data:{expectedRevision:await revision(tip)}});
  assert.equal(response.status(),400);
  await visibility(category,false);
  response=await author.request.post(base+'/api/admin/nodes/'+category+'/soft-delete',{headers:{Origin:base},
   data:{expectedRevision:await revision(category)}});
  assert.equal(response.status(),400,'existing Tip child prevents cascaded deletion');
  await visibility(category,true);
  await visibility(tip,false);
  const originalRevision=await revision(tip);
  const stale=await author.request.post(base+'/api/admin/nodes/'+tip+'/soft-delete',{headers:{Origin:base},
   data:{expectedRevision:originalRevision-1}});
  assert.equal(stale.status(),409);
  const denied=await anon.request.post(base+'/api/admin/nodes/'+tip+'/soft-delete',
   {headers:{Origin:base},data:{expectedRevision:originalRevision}});
  assert.ok([401,403].includes(denied.status()));
  // Actual editor button asks for explicit destructive-action confirmation.
  const page=await author.newPage();
  await page.goto(await adminEditorUrl(page, base, tip));
  await page.getByRole('heading',{name:prefix+'-leaf'+'を編集'}).waitFor();
  await page.getByRole('button',{name:'この項目を削除'}).click();
  const dialog=page.locator('dialog.eternalia-dialog[open]');
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /この画面からは復元できません。/);
  assert.doesNotMatch(await dialog.innerText(), /論理削除|復元画面|子要素や参照元/);
  assert.equal(await dialog.locator('button.action-primary.action-danger').innerText(),'削除');
  await dialog.getByRole('button',{name:'削除'}).click();
  await page.getByText('削除しました。',{exact:false}).waitFor();
  assert.equal((await nodes()).some(n=>n.id===tip),false);
  assert.equal((await anon.request.get(base+'/api/public/items/'+tip)).status(),404);
  const tree=await(await anon.request.get(base+'/api/public/series/'+series+'/tree')).json();
  assert.equal(tree.some(n=>n.id===tip),false);
  assert.equal((await anon.request.get(base+'/api/public/items/'+tip+'/path')).status(),404);
  response=await author.request.post(base+'/api/admin/nodes/'+tip+'/publish',{headers:{Origin:base},
    data:{expectedRevision:originalRevision+1}});
  assert.equal(response.status(),404,'deleted IDs cannot be republished');
  const draft=await create('tip',category,'unpublished');
  await page.goto(await adminEditorUrl(page, base, draft));
  await page.getByRole('heading',{name:prefix+'-unpublished'+'を編集'}).waitFor();
  await page.getByRole('button',{name:'この項目を削除'}).click();
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /この画面からは復元できません。/);
  assert.doesNotMatch(await dialog.innerText(), /論理削除|復元画面|子要素や参照元/);
  assert.ok((await dialog.innerText()).includes(prefix+'-unpublished'));
  assert.equal(await dialog.locator('button.action-primary.action-danger').innerText(),'削除');
  await dialog.getByRole('button',{name:'削除'}).click();
  await page.getByText('削除しました。',{exact:false}).waitFor();
  assert.equal((await nodes()).some(n=>n.id===draft),false);
  await visibility(category,false);
  response=await author.request.post(base+'/api/admin/nodes/'+category+'/soft-delete',{headers:{Origin:base},data:{expectedRevision:await revision(category)}});
  assert.equal(response.status(),200,'deleted children do not prevent parent deletion');
  assert.equal((await nodes()).some(n=>n.id===category),false);
 }finally{await browser.close()}
});
