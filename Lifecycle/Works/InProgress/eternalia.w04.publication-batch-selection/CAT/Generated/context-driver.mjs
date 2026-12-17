import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
export function createDriver(){
 let browser,ctx,page,base,f;
 return {
  async prepare(){
   assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
   base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
   f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));assert.ok(f.seriesA&&f.authorToken);
   browser=await chromium.launch({headless:true});ctx=await browser.newContext({viewport:{width:1280,height:900}});
   await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);page=await ctx.newPage();
  },
  async observeState(){return {};},
  async trigger(name, input){try{
   assert.equal(name,'公開対象の操作');
   const actionName = input['入力.操作'];
   const root='/admin/series/'+f.seriesA;
   const headers={Origin:base};
   const req=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers,data});assert.ok(r.ok(),method+' '+path+': '+await r.text());return r.json()};
   const nodes=()=>req('GET','/api/admin/nodes');
   const get=async id=>{const node=(await nodes()).find(n=>n.id===id);assert.ok(node);return node};
   const action=async(id,endpoint,body={})=>req('POST','/api/admin/nodes/'+id+'/'+endpoint,{expectedRevision:(await get(id)).revision,...body});
   const create=async(kind,parentId,title,details={},body='')=>(await req('POST','/api/admin/nodes',{kind,parentId,content:{title,body,details}})).id;
   const row=(id,p=page)=>p.locator('.publication-row').filter({has:p.locator('input[type=checkbox][value="'+id+'"]')});
   const check=id=>row(id).locator('input[type=checkbox]');
   const open=async(path,p=page)=>{const r=await p.goto(base+path);assert.equal(r?.status(),200)};
   const result=values=>{console.log('Actual observed output',JSON.stringify(values));return Object.fromEntries(Object.entries(values).map(([k,v])=>['出力.'+k,v]))};
   await open(root+'/publication');await check(f.chapter).waitFor();
   await check(f.chapter).check();await check(f.word).check();await page.getByLabel('領域').selectOption('stories');
   // The snapshot action label changes with the current visible selection.
   const publish=page.locator('.batch-toolbar').getByRole('button').first();
   const hidden=await publish.isDisabled()&&await page.getByText(f.prefix+'-visible-word',{exact:false}).count()>0;
   assert.ok(hidden);
   const modal = page.locator('dialog[open]');
   const selection = async () => await check(f.scheduled).isChecked()
     ? await check(f.chapter).isChecked() ? '両行' : '失敗行' : '不一致';
   const beforeChapter = await get(f.chapter), beforeScheduled = await get(f.scheduled);
   const snapshot = async (selected) => {
     const current = await get(f.chapter);
     const unchanged = JSON.stringify(beforeChapter) === JSON.stringify(current);
     if (unchanged) assert.deepEqual(await get(f.scheduled),beforeScheduled);
     return result({'確認中':await modal.isVisible(), '選択':selected,
       '反映':unchanged ? 'なし' : !current.isPublic && current.revision === beforeChapter.revision + 1 ? '成功行' : '不一致'});
   };
   if (actionName === '選択後に絞込') {
     assert.ok(await check(f.chapter).isChecked());
     return await snapshot(hidden ? '非表示を含む' : '不一致');
   }
   const release=page.getByRole('button',{name:'非表示の選択を解除',exact:true});
   if(await release.count())await release.click();else{await page.getByLabel('領域').selectOption('dictionaries');await check(f.word).uncheck();await page.getByLabel('領域').selectOption('stories')}
   await check(f.scheduled).check();const before=await get(f.chapter),second=await get(f.scheduled);
   await publish.click();const dialog=page.locator('dialog[open]');await dialog.waitFor();const contents=await dialog.innerText();
   const targets=contents.includes(before.draft.title)&&contents.includes(second.draft.title)&&contents.includes(f.prefix+'-part-A')&&contents.includes('2');
   assert.ok(targets);
   if (actionName === '二件を確認') return await snapshot(await selection());
   await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});
   const cancelled=await check(f.chapter).isChecked()&&await check(f.scheduled).isChecked()&&JSON.stringify(await get(f.chapter))===JSON.stringify(before)&&JSON.stringify(await get(f.scheduled))===JSON.stringify(second);
   assert.ok(cancelled);
   if (actionName === '取消') return await snapshot(await selection());
   assert.equal(actionName,'一件が競合');
   await req('PATCH','/api/admin/nodes/'+f.scheduled,{expectedRevision:second.revision,content:{...second.draft,title:second.draft.title+'-external'}});
   await page.getByRole('button',{name:'選択項目を非公開にする',exact:true}).click();
   await dialog.waitFor();await dialog.locator('button.dialog-confirm').click();
   await row(f.chapter).locator('[data-batch-result="success"]').waitFor();
   await row(f.scheduled).locator('[data-batch-result="failed"]').waitFor();
   await page.getByText('1件：非公開にしました。',{exact:true}).waitFor();
   const first=await get(f.chapter), failed=await get(f.scheduled);
   const kept=!await check(f.chapter).isChecked()&&await check(f.scheduled).isChecked();
   const rowResult=await row(f.chapter).locator('[data-batch-result="success"]').count()===1&&await row(f.scheduled).locator('[data-batch-result="failed"]').count()===1;
   assert.ok(!first.isPublic && failed.isPublic && rowResult && kept);
   return await snapshot(await selection());
  }finally{await browser.close()}}
 };
}
