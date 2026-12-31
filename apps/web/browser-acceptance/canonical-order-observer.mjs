/** Fixed disposable-DB scenario. Real Nuxt/Nest/PostgreSQL and Chromium. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import { selectSiblings, orderTitles, orderApply, moveRow } from './inline-order.mjs';
export async function observeCanonicalOrder(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const output=Object.fromEntries(['正規入口','固定所属種別','全兄弟のみ','取消保持','反映と再取得','公開順のみ変更','他親不変','競合保持','不正経路拒否','単語手動順なし'].map(k=>['出力.'+k,false]));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ja-JP'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='order-'+randomUUID(), header={Origin:base};
    const nodes=async()=>{const r=await ctx.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return await r.json();};
    const get=async id=>(await nodes()).find(n=>n.id===id);
    const create=async(kind,parentId,suffix)=>{
      const r=await ctx.request.post(base+'/api/admin/nodes',{headers:header,data:{kind,parentId,content:{title:prefix+'-'+suffix,body:suffix,details:{}}}});
      assert.equal(r.status(),201,await r.text());return (await r.json()).id;
    };
    const publish=async id=>{const r=await ctx.request.post(base+'/api/admin/nodes/'+id+'/publish',{headers:header,data:{expectedRevision:(await get(id)).revision}});assert.equal(r.status(),200,await r.text());};
    const s=await create('series',null,'series'), v=await create('volume',s,'volume'), p=await create('part',v,'part'), other=await create('part',v,'other-part');
    const a=await create('chapter',p,'A'), b=await create('chapter',p,'B'), c=await create('chapter',other,'C');
    for(const id of [s,v,p,other,a,b,c])await publish(id);
    const initial=new Map((await nodes()).map(n=>[n.id,n]));
    const root='/admin/series/'+s, grid=root+'/stories/chapters';
    const page=await ctx.newPage();await page.goto(base+root);
    await page.locator('main .admin-areas').waitFor();
    const legacy=await page.locator('main a[href^="/studio/order"]').count();
    await page.goto(base+grid);
    // SSR initially has no authoritative server clock. Wait for the actual
    // refreshed grid before choosing a parent, not just the server-rendered select.
    await page.getByRole('row').filter({has:page.getByRole('rowheader',{name:prefix+'-A',exact:true})}).getByRole('cell',{name:'閲覧 可 閲覧可能',exact:true}).waitFor();
    const parent=page.locator('select[data-parent-filter="part"]');await parent.waitFor();
    const unselected=await page.locator('main a[href^="'+root+'/order/"]').count();
    await selectSiblings(page,p);
    await page.locator('main a[href="'+root+'/create/chapter/'+p+'"]').waitFor();
    const list=orderTitles(page), main=page.locator('main');
    const beforeNames=[prefix+'-A',prefix+'-B'], afterNames=[prefix+'-B',prefix+'-A'];
    const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    output['出力.正規入口']=legacy===0&&unselected===0&&new URL(page.url()).pathname===grid&&await main.locator('.adjacent-order-actions').count()===2;
    output['出力.固定所属種別']=await parent.inputValue()===p&&(await main.innerText()).includes(prefix+'-part')&&(await main.innerText()).includes('章');
    output['出力.全兄弟のみ']=eq(await list.allInnerTexts(),beforeNames)&&!(await main.innerText()).includes(prefix+'-C');
    const search=page.locator('.grid-filters input[type=search]');
    await search.fill(prefix+'-A');
    assert.deepEqual(await list.allInnerTexts(),[prefix+'-A']);
    assert.equal(await main.locator('.adjacent-order-actions button:enabled, .grid-tools button, a[href*="/order/"]').count(),0);
    await search.fill(prefix+'-Z');
    assert.equal(await main.locator('.adjacent-order-actions, .grid-tools button, a[href*="/order/"]').count(),0);
    await search.fill('');
    assert.ok(await main.locator('.adjacent-order-actions button').first().isDisabled());
    assert.ok(await main.locator('.adjacent-order-actions button').last().isDisabled());
    const writes=[];page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).pathname==='/api/admin/order')writes.push(r.postDataJSON());});
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    const back=main.locator('.kind-navigation a[href="'+root+'/stories/parts"]');
    const confirm=()=>dialog.locator('button.dialog-confirm').click();
    const cancel=()=>dialog.locator('button').first().click();
    await moveRow(page,prefix+'-Aを下へ移動');assert.ok(await parent.isDisabled());assert.deepEqual(await list.allInnerTexts(),afterNames);
    await back.last().click();await dialog.waitFor();await cancel();
    await dialog.waitFor({state:'hidden'});
    output['出力.取消保持']=new URL(page.url()).pathname===grid&&eq(await list.allInnerTexts(),afterNames)&&writes.length===0;
    await page.getByRole('button',{name:'表示順を反映',exact:true}).click();await dialog.waitFor();
    const confirmation=await dialog.innerText();await cancel();await dialog.waitFor({state:'hidden'});
    output['出力.取消保持']&&=eq(await list.allInnerTexts(),afterNames)&&writes.length===0;
    await page.getByRole('button',{name:'表示順を反映',exact:true}).click();await dialog.waitFor();await confirm();
    await page.getByRole('status').filter({hasText:'順序を反映しました。'}).waitFor();
    const changed=new Map((await nodes()).map(n=>[n.id,n]));
    const req=writes[0];
    await page.reload();await selectSiblings(page,p);
    output['出力.反映と再取得']=writes.length===1&&req.parentId===p&&req.kind==='chapter'&&eq(req.orderedIds,[b,a])&&req.expectedRevisions[a]===initial.get(a).revision&&req.expectedRevisions[b]===initial.get(b).revision&&changed.get(a).order>changed.get(b).order&&eq(await list.allInnerTexts(),afterNames)&&confirmation.includes('読者に見える順序も変わります。')&&confirmation.includes(prefix+'-part')&&confirmation.includes(prefix+'-A')&&confirmation.includes(prefix+'-B');
    const pub=await ctx.request.get(base+'/api/public/series/'+s+'/tree');assert.equal(pub.status(),200);const pubTree=await pub.json();
    const entries=Array.isArray(pubTree)?pubTree:pubTree.nodes;
    const pubSiblings=entries.filter(n=>n.kind==='chapter'&&n.parentId===p).sort((x,y)=>x.order-y.order).map(n=>n.id);
    output['出力.公開順のみ変更']=eq(pubSiblings,[b,a])&&[a,b].every(id=>eq(changed.get(id).draft,initial.get(id).draft)&&eq(changed.get(id).published.value,initial.get(id).published.value));
    output['出力.他親不変']=eq(changed.get(c),initial.get(c));
    await moveRow(page,prefix+'-Aを上へ移動');assert.deepEqual(await list.allInnerTexts(),beforeNames);
    const stale=await get(a);const remote=await ctx.request.patch(base+'/api/admin/nodes/'+a,{headers:header,data:{expectedRevision:stale.revision,content:{...stale.draft,body:'remote edit',pages:['remote edit']}}});assert.equal(remote.status(),200,await remote.text());
    await page.getByRole('button',{name:'表示順を反映',exact:true}).click();await dialog.waitFor();await confirm();
    await main.locator('[role="alert"]').filter({hasText:/競合|更新|失敗/}).waitFor();
    const after=await get(a);
    output['出力.競合保持']=eq(await list.allInnerTexts(),beforeNames)&&after.draft.body==='remote edit'&&after.order===changed.get(a).order&&(await get(b)).order===changed.get(b).order;
    // Cancel remaining unsaved ordering on leaving the page.
    await page.getByRole('button',{name:'変更を取り消す',exact:true}).click();
    await orderApply(page).waitFor({state:'hidden'});
    output['出力.固定所属種別']&&=new URL(page.url()).pathname===grid&&await parent.inputValue()===p&&await parent.isEnabled();
    // Direct route tests, including an invalid kind and a parent from another series.
    const invalidPaths=['/admin/series/'+fixture.seriesB+'/order/chapter/'+p,root+'/order/volume/'+p,'/admin/series/'+fixture.seriesA+'/order/word/'+fixture.language];
    let rejected=true;
    for(const path of invalidPaths){
      const response=await page.goto(base+path);
      rejected&&=response.status()===404&&await page.locator('.order-list,.admin-node-grid,.adjacent-order-actions').count()===0&&await page.getByRole('button',{name:'表示順を反映',exact:true}).count()===0&&!(await page.locator('main').innerText()).includes(prefix+'-A');
    }
    const anonymous=await browser.newContext();const anon=await anonymous.newPage();await anon.goto(base+grid);await anon.waitForURL(u=>u.pathname==='/login',{timeout:5000}).catch(()=>{});
    output['出力.不正経路拒否']=rejected&&new URL(anon.url()).pathname==='/login';await anonymous.close();
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/dictionaries/words');await page.locator('.admin-node-grid').waitFor();
    await selectSiblings(page,fixture.language);
    output['出力.単語手動順なし']=await page.locator('main a[href*="/order/"], main .adjacent-order-actions').count()===0;
    console.log('canonical order observed',JSON.stringify(output));return output;
  }finally{await browser.close();}
}
