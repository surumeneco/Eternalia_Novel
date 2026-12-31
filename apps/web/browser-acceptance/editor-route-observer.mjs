/** U20/A01: fixed-scope author editor and Shell logout, real disposable HTTP/DB/browser. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
export async function observeEditorRoute() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL; assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const author=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:800}});
    await author.addCookies([{name:'eternalia_author',value:f.editorRouteLogoutToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const other=await browser.newContext();await other.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anonymous=await browser.newContext({locale:'ja-JP'});
    const page=await author.newPage(), anon=await anonymous.newPage();
    const read=async()=>{const r=await other.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return await r.json();};
    const before=await read(), root='/admin/series/'+f.seriesA;
    const cases=[['シリーズ','series',f.seriesA,null,null],['編','volume',f.volume,'stories/volumes',f.seriesA],['部','part',f.part,'stories/parts',f.volume],['章','chapter',f.chapter,'stories/chapters',f.part],['カテゴリ','category',f.category,'settings/categories',f.seriesA],['設定','tip',f.tip,'settings/tips',f.category],['言語','language',f.language,'dictionaries/languages',f.seriesA],['単語','word',f.word,'dictionaries/words',f.language],['文法','grammar',f.grammar,'dictionaries/grammar',f.language],['年代区分','periodization',f.period,'timeline/periods',f.seriesA],['出来事','event',f.event,'timeline/events',f.period]];
    let edit=true,create=true;
    for(const [label,kind,id,group,parent] of cases){
      await page.goto(base+(group?root+'/'+group+'/'+id+'/edit':root+'/edit'));
      const title=before.find(n=>n.id===id).draft.title;
      await page.getByRole('heading',{name:title+'を編集',exact:true}).waitFor();
      edit&&=await page.locator('.studio-editor input[data-field="title"]').first().inputValue()===title&&await page.locator('.studio-sidebar').count()===0;
      await page.goto(base+(parent?root+'/create/'+kind+'/'+parent:'/admin/series/create'));
      await page.locator('form.create-form').waitFor();
      const actualKind=await page.locator('.page-title h1').innerText();
      assert.equal(await page.locator('.create-kind').count(),0);
      const sidebarCount=await page.locator('.studio-sidebar').count();
      // Only the form's own kind selector is prohibited. The nested reference
      // search panel retains its independent material-kind filter.
      const selectorCount=await page.locator('form.create-form > label').getByRole('combobox',{name:'種類',exact:true}).count();
      if(actualKind!==label+'を追加'||sidebarCount!==0||selectorCount!==0)console.log('create scope mismatch',JSON.stringify({kind,label,actualKind,sidebarCount,selectorCount}));
      create&&=actualKind===label+'を追加'&&sidebarCount===0&&selectorCount===0;
    }
    await page.goto(base+root+'/settings/tips/'+f.tip+'/edit?section='+f.section);
    const child=page.locator('[data-child="'+f.section+'"] .section-draft');
    edit&&=await child.locator('[data-field=title]').inputValue()===before.find(n=>n.id===f.section).draft.title;
    await page.locator('.tip-section-list .child-add').click();
    create&&=await page.locator('.section-draft [data-field=title]').inputValue()===''&&new URL(page.url()).pathname===root+'/settings/tips/'+f.tip+'/edit';
    let denied=true;
    for(const path of ['/admin/series/'+f.seriesB+'/settings/tips/'+f.tip+'/edit',root+'/stories/chapters/'+f.tip+'/edit',root+'/create/word/'+f.languageB,root+'/create/chapter/'+randomUUID()]){
      await page.goto(base+path);await page.getByText(/(存在しないか|正しくありません)/).first().waitFor();
      denied&&=await page.locator('.studio-editor form').count()===0;
    }
    await anon.goto(base+root+'/stories/chapters/'+f.chapter+'/edit');await anon.waitForURL(u=>u.pathname==='/login');
    const authProtected=await anon.locator('.studio-editor,#global-navigation button[data-author-logout]').count()===0&&(await anonymous.request.get(base+'/api/admin/nodes')).status()===401;
    const oldAuthor=await page.goto(base+'/studio?item='+f.tip),oldAnon=await anon.goto(base+'/studio?create=series');
    const retired=oldAuthor.status()===404&&oldAnon.status()===404;
    await page.goto(base+root+'/settings/tips/'+f.tip+'/edit');await page.locator('.studio-editor input[data-field="title"]').first().waitFor();
    const logout=page.locator('#global-navigation button[data-author-logout]');
    let protectedDiscard=false,logoutOk=false;
    if(await logout.count()){
      const title=page.locator('.studio-editor input[data-field="title"]').first();const dirty=(await title.inputValue())+'-unsaved';await title.fill(dirty);
      await logout.click();await page.locator('dialog[open]').getByRole('button',{name:'キャンセル',exact:true}).click();
      protectedDiscard=await title.inputValue()===dirty&&(await author.request.get(base+'/api/admin/nodes')).status()===200;
      await page.evaluate(()=>sessionStorage.setItem('eternalia:chapter-recovery:synthetic','test'));
      await logout.click();await page.locator('dialog[open]').getByRole('button',{name:'破棄',exact:true}).click();
      await page.waitForURL(u=>u.pathname==='/login');await page.getByRole('link',{name:'Discordでログイン'}).waitFor();
      logoutOk=(await author.request.get(base+'/api/admin/nodes')).status()===401&&(await other.request.get(base+'/api/admin/nodes')).status()===200&&await page.evaluate(()=>sessionStorage.getItem('eternalia:chapter-recovery:synthetic'))===null&&await logout.count()===0;
    }
    const stable=ns=>JSON.stringify([...ns].sort((a,b)=>a.id.localeCompare(b.id)));
    const out={'出力.旧編集経路廃止':retired,'出力.正規編集所属':edit,'出力.正規作成所属':create,'出力.匿名保護':authProtected,'出力.不正指定拒否':denied,'出力.閲覧時変更なし':stable(before)===stable(await read()),'出力.ログアウト離脱保護':protectedDiscard,'出力.ログアウト可能':logoutOk};
    console.log('editor route observed',JSON.stringify(out));return out;
  }finally{await browser.close();}
}
