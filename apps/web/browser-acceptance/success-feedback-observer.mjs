/** A-DS08: five successful author operations through real HTTP/DB and one unknown outcome. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { selectSiblings, orderApply, moveRow } from './inline-order.mjs';

export async function observeSuccessFeedback() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  const records=[],unknowns=[];
  try {
    for(const width of [1280,320]){
      const ctx=await browser.newContext({locale:'ja-JP',viewport:{width,height:844},reducedMotion:'reduce'});
      await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
      const prefix='feedback-'+randomUUID(),headers={Origin:base};
      const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers,data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
      const create=async(kind,parentId,suffix)=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body:suffix,details:{}}})).id;
      const nodes=()=>request('GET','/api/admin/nodes'),get=async id=>(await nodes()).find(n=>n.id===id);
      const s=await create('series',null,'series'),v=await create('volume',s,'volume'),p=await create('part',v,'part'),a=await create('chapter',p,'A'),b=await create('chapter',p,'B');
      const root='/admin/series/'+s,page=await ctx.newPage();page.setDefaultTimeout(20000);
      async function open(path,locator){const r=await page.goto(base+path);assert.equal(r.status(),200);await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));await locator.waitFor();}
      async function confirm(){const d=page.locator('dialog.eternalia-dialog[open]');await d.waitFor();await d.locator('button.dialog-confirm').click();await d.waitFor({state:'hidden'});}
      async function record(name,message,effect){
        const item=page.locator('main [role=status]').filter({hasText:message});await item.waitFor();
        assert.equal(await item.count(),1);
        const style=await item.evaluate(e=>{
          const c=getComputedStyle(e),r=e.getBoundingClientRect();
          let bg='transparent';for(let p=e;p;p=p.parentElement){const b=getComputedStyle(p).backgroundColor;if(b!=='rgba(0, 0, 0, 0)'&&b!=='transparent'){bg=b;break;}}
          return {color:c.color,background:bg,fontSize:c.fontSize,fontWeight:c.fontWeight,lineHeight:c.lineHeight,margin:[c.marginTop,c.marginBottom],text:e.textContent.trim(),role:e.getAttribute('role'),within:r.width>0&&r.left>=-1&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1};
        });
        records.push({name,width,...style,effect:await effect()});
      }
      const editor=page.locator('.studio-editor'),title=editor.locator('input[data-field="title"]').first();
      await open(root+'/stories/volumes/'+v+'/edit',title);
      const changedTitle=prefix+'-renamed';await title.fill(changedTitle);await editor.getByRole('button',{name:'下書きを保存',exact:true}).click();
      await record('editor','下書きを保存しました。',async()=>{const n=await get(v);return n.draft.title===changedTitle&&!n.published;});
      const memoPath=root+'/memos',memoApi='/api'+memoPath,memo=page.locator('.memo-editor');
      await open(memoPath,page.getByRole('button',{name:'新規メモ',exact:true}));await page.getByRole('button',{name:'新規メモ',exact:true}).click();
      await memo.locator('input[data-field="title"]').fill(prefix+'-memo');await memo.locator('textarea').fill('saved body');await memo.getByRole('button',{name:'保存',exact:true}).click();
      let savedMemo;
      await record('memo','メモを保存しました。',async()=>{savedMemo=(await request('GET',memoApi)).find(n=>n.title===prefix+'-memo');return savedMemo?.body==='saved body';});
      const addEntry=page.getByRole('button',{name:/新規入力$/});
      await open('/admin/masters/classifications',addEntry);
      await addEntry.click();
      const master=page.locator('.master-table tbody tr').first();
      await master.locator('input').first().fill(prefix);await master.locator('input').nth(1).fill(prefix+'-entry');
      await master.getByRole('button',{name:'保存',exact:true}).click();
      await record('master','項目を追加しました。',async()=>(await request('GET','/api/admin/masters/classifications')).some(n=>n.name===prefix+'-entry'&&n.kind===prefix));
      const row=page.locator('.publication-row').filter({has:page.locator('input[type=checkbox][value="'+a+'"]')});
      await open(root+'/publication',row.getByRole('button',{name:/^原稿を公開 - .+/}));
      await row.getByRole('button',{name:/^原稿を公開 - .+/}).click();await confirm();
      await record('publication','公開しました。',async()=>{const n=await get(a);return !!n.published&&n.isPublic===true;});
      await open(root+'/stories/chapters',page.locator('.admin-node-grid'));
      await selectSiblings(page,p);await moveRow(page,prefix+'-Aを下へ移動');
      await orderApply(page).click();await confirm();
      await record('order','順序を反映しました。',async()=>JSON.stringify((await nodes()).filter(n=>n.kind==='chapter'&&n.parentId===p).sort((x,y)=>x.order-y.order).map(n=>n.id))===JSON.stringify([b,a]));
      await open(memoPath,page.locator('.memo-list button').filter({hasText:prefix+'-memo'}));await page.locator('.memo-list button').filter({hasText:prefix+'-memo'}).click();
      await memo.locator('textarea').fill('unsaved after failure');
      await page.route(base+memoApi+'/'+savedMemo.id,async route=>{if(route.request().method()==='PATCH')await route.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503}'});else await route.continue();});
      await memo.getByRole('button',{name:'保存',exact:true}).click();const alert=page.locator('main [role=alert]').filter({hasText:'保存結果を確認できませんでした'});await alert.waitFor();
      unknowns.push(await alert.count()===1&&await page.locator('main [role=status]').filter({hasText:'メモを保存しました。'}).count()===0&&await memo.locator('textarea').inputValue()==='unsaved after failure'&&(await request('GET',memoApi)).find(n=>n.id===savedMemo.id)?.body==='saved body');
      await ctx.close();
    }
    const shape=r=>JSON.stringify([r.color,r.fontSize,r.fontWeight,r.lineHeight,r.margin]);
    const out={'出力.成功通知の共通外観':[1280,320].every(w=>new Set(records.filter(r=>r.width===w).map(shape)).size===1)&&records.every(r=>r.within),
      '出力.成功内容の実操作一致':records.length===10&&records.every(r=>r.effect&&r.role==='status'&&r.text.length>0),
      '出力.未確認と成功の分離':unknowns.length===2&&unknowns.every(Boolean)};
    console.log('success feedback evidence',JSON.stringify({records,unknowns}));
    console.log('success feedback observed',JSON.stringify(out));return out;
  }finally{await browser.close();}
}
