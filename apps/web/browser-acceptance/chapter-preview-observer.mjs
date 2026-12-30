/** Fixed, disposable-DB browser scenario shared by the CAT driver and product regression.
 * The server save conflict is intentional; preview must not resolve it or write.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { selectUiLanguage } from './ui-language.mjs';

export async function observeChapterPreview() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const output=Object.fromEntries(['独立経路','未保存元明示','未保存本文','編集復帰','直接保存元明示','直接保存本文','プレビュー書込なし','重複なし','他系列遮断'].map(k=>['出力.'+k,false]));
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const suffix=randomUUID();
    const savedTitle='Saved draft '+suffix;
    const originalPages=['Saved first '+suffix,'Saved second '+suffix];
    const created=await context.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind:'chapter',parentId:fixture.part,content:{title:savedTitle,body:originalPages.join('[[page]]'),pages:originalPages,details:{}}}});
    assert.equal(created.status(),201,await created.text());
    const id=(await created.json()).id;
    const getNode=async()=>{
      const response=await context.request.get(base+'/api/admin/nodes');
      assert.equal(response.status(),200);
      const item=(await response.json()).find(n=>n.id===id);assert.ok(item);return item;
    };
    const root='/admin/series/'+fixture.seriesA+'/stories/chapters/'+id, edit=root+'/edit', preview=root+'/preview';
    const page=await context.newPage();
    await page.goto(base+edit);
    const editor=page.locator('.studio-editor'), title=editor.locator('input[required][data-field="title"]'), body=editor.locator('textarea.manuscript-body'), selector=editor.locator('.page-controls select');
    await body.waitFor({timeout:10000});
    output['出力.重複なし']=await editor.locator('.rich-content').count()===0;
    // Change the saved draft from a separate writer before editing this stale form.
    const before=await getNode(), savedPages=['Remote first '+suffix,'Remote second '+suffix];
    const remote=await context.request.patch(base+'/api/admin/nodes/'+id,{headers:{Origin:base},data:{expectedRevision:before.revision,content:{...before.draft,pages:savedPages,body:savedPages.join('[[page]]')}}});
    assert.equal(remote.status(),200,await remote.text());
    const remoteState=await getNode();
    const localTitle='Unsaved title '+suffix, localPages=['Local first ｜親文字《よみ》 '+suffix,'Local second '+suffix];
    await title.fill(localTitle);await body.fill(localPages[0]);await selector.selectOption('1');await body.fill(localPages[1]);
    await page.getByText('他の編集元との改訂競合を検知しました。',{exact:false}).first().waitFor({timeout:15000});
    const writes=[];
    page.on('request',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.method())&&new URL(r.url()).pathname.startsWith('/api/'))writes.push([r.method(),new URL(r.url()).pathname]);});
    await page.locator('main a[href="'+preview+'"]').click();
    // Old implementation opens the discard dialog instead of entering preview.
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    const outcome=await Promise.race([page.waitForURL(u=>u.pathname===preview,{timeout:10000}).then(()=>true),dialog.waitFor({timeout:10000}).then(()=>false)]);
    output['出力.独立経路']=outcome;
    if(outcome){
      await page.locator('.rich-content .rich-body').first().waitFor();
      output['出力.未保存元明示']=await page.getByText('未保存の入力',{exact:true}).isVisible()&&await page.getByRole('heading',{name:localTitle,exact:true}).isVisible();
      // Enter on the edited page. Reading an earlier page must not move the editor.
      const second=await page.locator('.rich-body').innerText();
      await page.locator('.reading-pages[data-position="top"]').getByRole('button',{name:'前のページ'}).click();
      const first=await page.locator('.rich-body').innerText();
      const ruby=await page.locator('.rich-body ruby rt').allTextContents();
      output['出力.未保存本文']=first.includes('Local first')&&ruby.includes('よみ')&&second.includes(localPages[1]);
    }else await dialog.getByRole('button').first().click();
    // Another tab has no editor handoff and must only show the saved draft.
    const direct=await context.newPage();
    await direct.goto(base+preview);await direct.locator('.rich-content .rich-body').first().waitFor();
    await direct.waitForFunction(()=>!!document.querySelector('.reading-pages[data-position="top"]'));
    const savedJa=await direct.getByText('保存済みの下書き',{exact:true}).isVisible();
    const savedFirst=await direct.locator('.rich-body').innerText();
    await direct.locator('.reading-pages[data-position="top"]').getByRole('button',{name:'次のページ'}).click();
    output['出力.直接保存本文']=savedFirst.includes(savedPages[0])&&(await direct.locator('.rich-body').innerText()).includes(savedPages[1])&&await direct.getByRole('heading',{name:savedTitle,exact:true}).isVisible();
    await selectUiLanguage(direct,'en');
    output['出力.直接保存元明示']=savedJa&&await direct.getByText('Saved draft',{exact:true}).isVisible();
    await direct.goto(base+'/admin/series/'+fixture.seriesB+'/stories/chapters/'+id+'/preview');
    await direct.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    output['出力.他系列遮断']=await direct.locator('.rich-content').count()===0&&!(await direct.locator('main').innerText()).includes(savedTitle);
    await direct.close();
    if(outcome){
      // The explicit return and the ancestor breadcrumb intentionally lead to the same editor.
      await page.getByRole('link',{name:'編集に戻る',exact:true}).click();await page.waitForURL(u=>u.pathname===edit);await body.waitFor();
      const retained=await title.inputValue()===localTitle&&await selector.inputValue()==='1'&&await body.inputValue()===localPages[1];
      await selector.selectOption('0');
      output['出力.編集復帰']=retained&&await body.inputValue()===localPages[0]&&await page.getByText('他の編集元との改訂競合を検知しました。',{exact:false}).first().isVisible();
    }
    const after=await getNode();
    output['出力.プレビュー書込なし']=writes.length===0&&after.revision===remoteState.revision&&JSON.stringify(after.draft)===JSON.stringify(remoteState.draft)&&JSON.stringify(after.published)===JSON.stringify(remoteState.published);
    console.log('chapter preview observed',JSON.stringify(output),'preview writes',JSON.stringify(writes));
    return output;
  } finally {await browser.close();}
}
