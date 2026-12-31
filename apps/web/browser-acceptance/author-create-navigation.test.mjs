import { openCandidates, chooseCandidate, candidateIds } from './candidate-search.mjs';
import { selectUiLanguage } from './ui-language.mjs';
/** CM-09 / AC-66: author-only new item paths from home/section listings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
const types={
  stories:{kind:'volume',label:'このシリーズに新しい編を作成'},
  settings:{kind:'category',label:'このシリーズに新しいカテゴリを作成'},
  dictionaries:{kind:'language',label:'このシリーズに新しい言語を作成'},
  timeline:{kind:'periodization',label:'このシリーズに新しい年代区分を作成'},
};
const kindLabels={series:'シリーズ',volume:'編',part:'部',chapter:'章',category:'カテゴリ',tip:'設定',tipSection:'設定項目',language:'言語',word:'単語',grammar:'文法',periodization:'年代区分',event:'出来事'};
const titleLabels={series:'シリーズ名',volume:'編の題名',part:'部の題名',chapter:'章の題名',
  category:'カテゴリ名',tip:'設定名',tipSection:'項目名',language:'言語名',word:'綴り',
  grammar:'項目名',periodization:'年代区分名',event:'出来事名'};
async function assertFixedKind(form,kind){
  await form.locator('input[required][data-field="title"]').waitFor();
  assert.equal(await form.getByRole('textbox',{name:titleLabels[kind],exact:true}).count(),1,kind);
  assert.equal(await form.locator('.create-kind').count(),0);
  assert.equal(await form.page().locator('.page-title h1').innerText(),kindLabels[kind]+'を追加');
  assert.equal(await form.locator(':scope > label').getByRole('combobox',{name:'種類',exact:true}).count(),0,
    'canonical creation must not offer a disabled or editable kind selector');
}
async function assertParentContext(page,kind,parents,create){
  if(!create)await page.locator('main .studio-editor').getByRole('textbox',{name:titleLabels[kind],exact:true}).waitFor();
  const crumbs=await page.locator('main .topic-path a').allTextContents();
  const heading=await page.locator('.page-title h1').innerText();
  assert.ok(!crumbs.includes(heading));
  const expected=parents.map(n=>n.draft.title);
  assert.deepEqual(crumbs.filter(value=>expected.includes(value)),expected);
  assert.equal(await page.locator('.create-parent,.tip-create-parent,.edit-parent').count(),0);
  assert.equal(await page.locator('.studio-sidebar').count(),0);
}

test('CM-09: author-only home and area creation paths use validated canonical creation and edit routes',
  {timeout:240_000},async()=>{
  assert.ok(base?.startsWith('http://127.0.0.1:'));
  const browser=await chromium.launch({headless:true});
  try{
    const anonymous=await browser.newContext();
    const anon=await anonymous.newPage();
    await anon.goto(base+'/');
    await anon.locator('main').getByRole('heading',{name:'シリーズ一覧'}).waitFor();
    assert.equal(await anon.getByRole('link',{name:'新規シリーズ'}).count(),0);
    await anon.goto(base+'/series/'+fixture.seriesA+'/stories');
    await anon.getByRole('heading',{name:'ストーリー'}).waitFor();
    assert.equal(await anon.getByRole('link',{name:'新規シリーズ'}).count(),0);
    assert.equal(await anon.getByRole('link',{name:types.stories.label}).count(),0);
    await anon.goto(base+'/admin/series/create');
    await anon.getByText('編集するには、許可された作者のDiscordアカウントで認証してください。',{exact:false}).waitFor();
    assert.equal(await anon.locator('form.create-form').count(),0);
    await anonymous.close();

    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage();
    await page.goto(base+'/');
    const seriesCreate=page.getByRole('link',{name:'新規シリーズ'});
    await seriesCreate.waitFor();
    assert.equal(await seriesCreate.getAttribute('href'),'/admin/series/create');
    await seriesCreate.click();
    await page.getByRole('heading',{name:'シリーズを追加',exact:true}).waitFor();
    await assertFixedKind(page.locator('form.create-form'),'series');
    await assertParentContext(page,'series',[],true);
    const newSeries=fixture.prefix+'-created-from-home';
    await page.locator('form.create-form input[data-field="title"]').fill(newSeries);
    await page.locator('form.create-form').getByLabel('概要',{exact:true}).fill('シリーズ概要');
    await page.getByRole('button',{name:'作成',exact:true}).click();
    await page.getByRole('heading',{name:newSeries+'を編集'}).waitFor();
    const list=async()=>{
      const response=await context.request.get(base+'/api/admin/nodes');
      assert.equal(response.status(),200);
      return response.json();
    };
    const created=(await list()).find(n=>n.draft.title===newSeries);
    assert.ok(created);
    assert.equal(created.kind,'series');
    assert.equal(created.parentId,null);
    assert.equal(created.draft.body,'シリーズ概要');
    await page.waitForURL(url=>url.pathname==='/admin/series/'+created.id+'/edit');
    assert.equal(new URL(page.url()).pathname,'/admin/series/'+created.id+'/edit',
      'successful deep link creation should navigate to the created node');

    for(const [area,expected] of Object.entries(types)){
      await page.goto(base+'/series/'+fixture.seriesA+'/'+area);
      await page.getByRole('heading',{name:area==='stories'?'ストーリー':
        area==='settings'?'設定集':area==='dictionaries'?'辞書':'年表'}).waitFor();
      const link=page.getByRole('link',{name:expected.label,exact:true});
      await link.waitFor();
      const href=await link.getAttribute('href');
      assert.equal(new URL(href,base).pathname,'/admin/series/'+fixture.seriesA+'/create/'+expected.kind+'/'+fixture.seriesA,area);
      await link.click();
      await page.getByRole('heading',{name:kindLabels[expected.kind]+'を追加',exact:true}).waitFor();
      await assertFixedKind(page.locator('form.create-form'),expected.kind);
      await assertParentContext(page,expected.kind,[],true);
      if(area==='stories'){
        const newArc=fixture.prefix+'-created-from-collection';
        await page.locator('form.create-form input[data-field="title"]').fill(newArc);
        await page.locator('form.create-form').getByLabel('概要',{exact:true}).fill('編概要');
        await page.getByRole('button',{name:'作成',exact:true}).click();
        await page.getByRole('heading',{name:newArc+'を編集'}).waitFor();
        const item=(await list()).find(n=>n.draft.title===newArc);
        assert.ok(item);
        assert.equal(item.parentId,fixture.seriesA);
        assert.equal(item.kind,'volume');
        assert.equal(item.draft.body,'編概要');
        await page.waitForURL(url=>url.pathname==='/admin/series/'+fixture.seriesA+'/stories/volumes/'+item.id+'/edit');
      }
    }
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/chapter/'+fixture.seriesA);
    await page.getByText('新規作成の対象または種類が正しくありません。').waitFor();
    assert.equal(await page.locator('form.create-form').count(),0);
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/tip/nonexistent');
    await page.getByText('新規作成の対象または種類が正しくありません。').waitFor();
    assert.equal(await page.locator('form.create-form').count(),0);

    await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/word/'+fixture.languageB);
    await page.getByText('新規作成の対象または種類が正しくありません。').waitFor();
    assert.equal(await page.locator('form.create-form').count(),0,'foreign series parent refused');
    // The mounted grid replaces the server-rendered selector after refreshing author access.
    const refreshed=page.waitForResponse(r=>r.url()===base+'/api/admin/grid/word?seriesId='+fixture.seriesA);
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/dictionaries/words');
    const response=await refreshed;
    assert.equal(response.status(),200);
    await response.finished();
    await page.locator('[data-parent-filter="language"]').selectOption(fixture.language);
    const wordLink=page.locator('.grid-create a[href="/admin/series/'+fixture.seriesA+'/create/word/'+fixture.language+'"]');
    await wordLink.click();
    const createForm=page.locator('form.create-form');
    await createForm.waitFor();
    await assertFixedKind(createForm,'word');
    const languageParent=(await list()).find(n=>n.id===fixture.language);
    await assertParentContext(page,'word',[languageParent],true);
    await createForm.locator('input[data-field="title"]').fill(fixture.prefix+'-canonical-new-word');
    await createForm.getByRole('button',{name:'作成',exact:true}).click();
    await page.getByRole('heading',{name:fixture.prefix+'-canonical-new-word'+'を編集'}).waitFor();
    const createdWord=(await list()).find(n=>n.draft.title===fixture.prefix+'-canonical-new-word');
    assert.ok(createdWord);
    assert.equal(createdWord.parentId,fixture.language);
    await page.waitForURL(url=>url.pathname==='/admin/series/'+fixture.seriesA+'/dictionaries/words/'+createdWord.id+'/edit');
    await assertParentContext(page,'word',[languageParent],false);
    assert.equal((await context.request.get(base+'/api/public/items/'+createdWord.id)).status(),404);
    // Every remaining canonical child kind must create under its admitted parent,
    // navigate to its own editor, and remain unpublished until explicit publication.
    for(const [kind,parent,group] of [
      ['part',fixture.volume,'stories/parts'],
      ['chapter',fixture.part,'stories/chapters'],
      ['category',fixture.seriesA,'settings/categories'],
      ['tip',fixture.category,'settings/tips'],
      ['language',fixture.seriesA,'dictionaries/languages'],
      ['grammar',fixture.language,'dictionaries/grammar'],
      ['periodization',fixture.seriesA,'timeline/periods'],
      ['event',fixture.period,'timeline/events'],
    ]){
      const title=fixture.prefix+'-canonical-new-'+kind;
      let relationFixture;
      if(kind==='tip'){
        const headers={Origin:base};
        const make=async(kind,parentId,name)=>{
          const r=await context.request.post(base+'/api/admin/nodes',{headers,data:{kind,parentId,content:{title:name,body:'',details:{}}}});
          assert.equal(r.status(),201,await r.text());return (await r.json()).id;
        };
        const categoryA=(await list()).find(n=>n.id===fixture.category).draft.title;
        const categoryB=fixture.prefix+'-related-category';
        const otherCategory=await make('category',fixture.seriesA,categoryB);
        const foreignCategory=await make('category',fixture.seriesB,fixture.prefix+'-foreign-related-category');
        const sharedTitle=fixture.prefix+'-same-related';
        relationFixture={categoryA,categoryB,sharedTitle,a:await make('tip',fixture.category,sharedTitle),b:await make('tip',otherCategory,sharedTitle),foreign:await make('tip',foreignCategory,sharedTitle)};
      }
      await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/'+kind+'/'+parent);
      const form=page.locator('form.create-form');
      await form.waitFor();
      await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      await assertFixedKind(form,kind);
      const snapshot=await list();
      const directParent=snapshot.find(n=>n.id===parent);
      const expectedParents=kind==='chapter'?[snapshot.find(n=>n.id===directParent.parentId),directParent]:directParent.kind==='series'?[]:[directParent];
      await assertParentContext(page,kind,expectedParents,true);
      await form.locator('input[data-field="title"]').fill(title);
      if(kind==='periodization') await form.locator('.timeline-year-editor input').fill('12');
      if(kind==='part') await form.getByLabel('あらすじ',{exact:true}).fill('部あらすじ');
      if(kind==='grammar') await form.getByLabel('解説',{exact:true}).fill('文法解説');
      if(kind==='language'){
        await form.getByLabel('使用時期',{exact:true}).fill('古代〜中世');
        await form.getByLabel('概要',{exact:true}).fill('言語の概要');
      }
      let expectedTagIds=[],expectedRelatedIds=[];
      if(kind==='tip'){
        const headers={Origin:base},tagApi=id=>base+'/api/admin/series/'+id+'/masters/tags';
        const ownResponse=await context.request.post(tagApi(fixture.seriesA),{headers,data:{group:'tip',name:fixture.prefix+'-create-own',order:10}});
        const foreignResponse=await context.request.post(tagApi(fixture.seriesB),{headers,data:{group:'tip',name:fixture.prefix+'-create-foreign',order:10}});
        assert.equal(ownResponse.status(),201,await ownResponse.text());assert.equal(foreignResponse.status(),201,await foreignResponse.text());
        const own=await ownResponse.json(),foreign=await foreignResponse.json();
        const picker=form.locator('.tag-picker');const select=picker.locator('.tag-add');
        await form.locator('textarea[data-field="body"]').fill('creation summary');
        await picker.getByRole('button',{name:'タグ候補を再読込',exact:true}).click();
        assert.ok((await candidateIds(select)).includes(own.id));
        assert.ok(!(await candidateIds(select)).includes(foreign.id));
        await chooseCandidate(select,own.id);
        const managerLink=picker.getByRole('link',{name:'タグ管理',exact:true});await managerLink.scrollIntoViewIfNeeded();
        const scrollBefore=await page.evaluate(()=>window.scrollY);await managerLink.click();
        const manager=page.locator('dialog.tag-management-dialog[open]');
        await manager.getByRole('button',{name:/新規入力$/}).click();
        assert.equal(await manager.getByLabel('新規タグ用途').inputValue(),'tip');
        await manager.getByRole('textbox',{name:'新規名称'}).fill(fixture.prefix+'-create-from-modal');
        await manager.getByRole('button',{name:'保存',exact:true}).click();
        await manager.getByText('項目を追加しました。',{exact:true}).waitFor();
        await manager.getByRole('button',{name:'編集に戻る',exact:true}).click();await manager.waitFor({state:'hidden'});
        const added=(await (await context.request.get(tagApi(fixture.seriesA))).json()).find(tag=>tag.name===fixture.prefix+'-create-from-modal');assert.ok(added);
        assert.equal(await form.locator('input[data-field="title"]').inputValue(),title);
        assert.equal(await form.locator('textarea[data-field="body"]').inputValue(),'creation summary');
        assert.ok((await picker.locator('.tag-list').innerText()).includes(own.name));
        assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-scrollBefore)<=2);
        assert.ok(!(await list()).some(n=>n.draft.title===title),'tag management must not create a setting');
        assert.ok((await candidateIds(select)).includes(added.id));
        await chooseCandidate(select,added.id);
        expectedTagIds=[own.id,added.id];
        const {categoryA,categoryB,sharedTitle,a,b,foreign:foreignTip}=relationFixture;
        const relationSelect=form.locator('.related-add');
        const options=await openCandidates(relationSelect);
        const values=await options.evaluateAll(els=>Object.fromEntries(els.map(el=>[el.dataset.candidateId,el.getAttribute('aria-label')])));
        assert.equal(values[foreignTip],undefined);
        assert.equal(await options.locator('.bi-chevron-right').count(),await options.count());
        assert.equal(values[a],categoryA+' › '+sharedTitle);
        assert.equal(values[b],categoryB+' › '+sharedTitle);
        for(const id of [a,b]){
          await chooseCandidate(relationSelect,id);
          assert.ok(!(await candidateIds(relationSelect)).includes(id));
        }
        const selectedRelations=form.locator('.related-list li');
        await selectedRelations.nth(1).getByRole('button',{name:categoryB+' › '+sharedTitle+'を上へ',exact:true}).click();
        assert.ok((await selectedRelations.nth(0).innerText()).includes(categoryB));
        assert.ok((await selectedRelations.nth(1).innerText()).includes(categoryA));
        assert.equal(await form.locator('input[data-field="title"]').inputValue(),title);
        assert.deepEqual(await picker.locator('.tag-list li span').allTextContents(),[own.name,added.name]);
        expectedRelatedIds=[b,a];
      }
      const response=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/admin/nodes');
      await form.getByRole('button',{name:'作成',exact:true}).click();
      const createdResponse=await response;
      assert.equal(createdResponse.status(),201,kind);
      const {id}=await createdResponse.json();
      await page.waitForURL(url=>url.pathname==='/admin/series/'+fixture.seriesA+'/'+group+'/'+id+'/edit');
      // The creating Studio instance can briefly render the saved node before
      // the canonical editor mounts. Observe only the admitted edit page.
      await page.locator('.admin-editor-page .page-title').getByRole('heading',{name:title+'を編集',exact:true}).waitFor();
      await assertParentContext(page,kind,expectedParents,false);
      const node=(await list()).find(n=>n.id===id);
      assert.equal(node?.kind,kind);
      assert.equal(node?.parentId,parent);
      assert.equal(node?.draft.title,title);
      if(kind==='periodization') assert.equal(node.draft.details.relativeYears,'12');
      if(kind==='part') assert.equal(node.draft.body,'部あらすじ');
      if(kind==='grammar') assert.equal(node.draft.body,'文法解説');
      if(kind==='tip'){assert.equal(node?.draft.body,'creation summary');assert.deepEqual(JSON.parse(node.draft.details.tagIds),expectedTagIds);assert.deepEqual(JSON.parse(node.draft.details.relatedTipIds),expectedRelatedIds);assert.equal(node.published,null);for(const target of (await list()).filter(n=>expectedRelatedIds.includes(n.id)))assert.ok(!JSON.parse(target.draft.details.relatedTipIds??'[]').includes(id),'related settings must not acquire inverse links');}
      assert.equal((await context.request.get(base+'/api/public/items/'+id)).status(),404,kind);
      if(kind==='language'){
        assert.equal(node.draft.details.usagePeriod,'古代〜中世');
        assert.equal(node.draft.body,'言語の概要');
        const headers={Origin:base};
        const grammar=await context.request.post(base+'/api/admin/nodes',{headers,data:{kind:'grammar',parentId:id,content:{title:title+'-grammar',body:'文法説明',details:{}}}});
        assert.equal(grammar.status(),201,await grammar.text());
        const grammarId=(await grammar.json()).id;
        await page.reload();
        const editor=page.locator('.admin-editor-page .studio-editor > form');
        await editor.getByLabel('使用時期',{exact:true}).waitFor();
        assert.equal(await editor.getByLabel('使用時期',{exact:true}).inputValue(),'古代〜中世');
        assert.equal(await editor.getByLabel('概要',{exact:true}).inputValue(),'言語の概要');
        const grammarList=editor.locator('.language-grammar-list');
        const grammarLink=grammarList.locator('li .child-name');
        await grammarLink.waitFor();
        assert.deepEqual(await grammarLink.allTextContents(),[title+'-grammar']);
        assert.equal(await grammarLink.locator('xpath=ancestor::li').getAttribute('data-child'),grammarId);
        await grammarLink.click();
        const child=grammarList.locator('.section-draft');
        await child.locator('textarea').waitFor();
        assert.equal(await child.locator('textarea').inputValue(),'文法説明');
        assert.equal(await child.locator('.jst-field:visible').count(),0);
        await child.locator('button:has(.bi-calendar-plus)').click();
        assert.equal(await child.locator('.jst-field:visible').count(),1);
        await grammarLink.click();await child.waitFor({state:'hidden'});
        const publish=async()=>{
          const current=(await list()).find(n=>n.id===id);
          const r=await context.request.post(base+'/api/admin/nodes/'+id+'/publish',{headers,data:{expectedRevision:current.revision}});
          assert.equal(r.status(),200,await r.text());
        };
        await publish();
        const readPeriod=async()=>{
          const r=await fetch(base+'/api/public/items/'+id);
          assert.equal(r.status,200);
          return (await r.json()).content.details.usagePeriod;
        };
        assert.equal(await readPeriod(),'古代〜中世');
        await page.reload();
        await editor.getByLabel('使用時期',{exact:true}).fill('近代');
        const saved=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname==='/api/admin/nodes/'+id);
        await editor.getByRole('button',{name:'下書きを保存',exact:true}).click();
        assert.equal((await saved).status(),200);
        await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
        assert.equal((await list()).find(n=>n.id===id).draft.details.usagePeriod,'近代');
        assert.equal(await readPeriod(),'古代〜中世');
        const reader=await browser.newContext();
        const readerPage=await reader.newPage();
        try{
          const publicRoot='/series/'+fixture.seriesA+'/dictionaries';
          await readerPage.goto(base+publicRoot);
          await readerPage.locator('.domain-list').getByText('使用時期：古代〜中世',{exact:false}).waitFor();
          await readerPage.goto(base+publicRoot+'/'+id+'/details');
          await readerPage.locator('article dd').getByText('古代〜中世',{exact:true}).waitFor();
          assert.equal(await readerPage.locator('article').getByText('近代',{exact:true}).count(),0);
          await publish();
          await readerPage.reload();
          await readerPage.locator('article dd').getByText('近代',{exact:true}).waitFor();
          assert.equal(await readPeriod(),'近代');
        }finally{await reader.close();}
      }
    }
    await page.goto(base+'/series/'+fixture.seriesA+'/stories');
    await page.getByRole('link',{name:types.stories.label}).first().waitFor();
    await selectUiLanguage(page, 'en');
    await page.getByRole('link',{name:'Create a new arc in this series'}).first().waitFor();
    await page.getByRole('link',{name:fixture.prefix+'-world-A'}).waitFor();
    await context.close();
  }finally{await browser.close()}
});
