/** LG-08 / #209: disposable PostgreSQL + real HTTP/Nuxt editor. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('LG-08: rename collision transfers all meanings without saving either word; large transfers retain all input', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback HTTP required');
  const browser = await chromium.launch({headless:true});
  try {
    const author = await browser.newContext({viewport:{width:390,height:844}});
    await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-rename-handoff';
    const headers = {Origin:base};
    async function node(id) {
      const response = await author.request.get(base+'/api/admin/nodes');
      assert.equal(response.status(),200,await response.text());
      const value=(await response.json()).find(n=>n.id===id); assert.ok(value);return value;
    }
    async function create(kind,parentId,title,details={}) {
      const response=await author.request.post(base+'/api/admin/nodes',{headers,data:{kind,parentId,content:{title,body:'',details}}});
      assert.equal(response.status(),201,await response.text());return (await response.json()).id;
    }
    async function publish(id) {
      const response=await author.request.post(base+'/api/admin/nodes/'+id+'/publish',{headers,data:{expectedRevision:(await node(id)).revision}});
      assert.equal(response.status(),200,await response.text());
    }
    async function publicContent(id) {
      const response=await reader.request.get(base+'/api/public/items/'+id);
      assert.equal(response.status(),200,await response.text());return (await response.json()).content;
    }
    const series=await create('series',null,prefix+'-series');
    const [noun,verb,adj]=Array.from({length:3},()=>randomUUID());
    const language=await create('language',series,prefix+'-language',{wordClasses:JSON.stringify([
      {id:noun,name:'名詞',description:''},{id:verb,name:'動詞',description:''},{id:adj,name:'形容詞',description:''},
    ])});
    const meaning=(partOfSpeechId,definition,etymologies=[])=>({id:randomUUID(),partOfSpeechId,definition,etymologies});
    const origin=await create('word',language,prefix+'-origin',{meanings:JSON.stringify([meaning(noun,'起源')])});
    const targetMeanings=[meaning(noun,'既存名詞1'),meaning(verb,'既存動詞'),meaning(noun,'既存名詞2')];
    const target=await create('word',language,prefix+'-X',{meanings:JSON.stringify(targetMeanings)});
    const input=[meaning(verb,'入力動詞',[{id:randomUUID(),languageId:language,wordId:origin,note:'入力語源'}]),meaning(noun,'入力名詞',[{id:randomUUID(),note:'参照なし語源'}]),meaning(adj,'入力形容詞')];
    const source=await create('word',language,prefix+'-source',{meanings:JSON.stringify(input)});
    const full=await create('word',language,prefix+'-full',{meanings:JSON.stringify(Array.from({length:30},(_,i)=>meaning(noun,'full '+i)))});
    for(const id of [series,language,origin,target,source,full])await publish(id);
    const targetPublic=await publicContent(target),sourcePublic=await publicContent(source);
    const targetOriginal=await node(target);
    const renamed=await author.request.patch(base+'/api/admin/nodes/'+target,{headers,data:{expectedRevision:targetOriginal.revision,content:{...targetOriginal.draft,title:prefix+'-Y'}}});
    assert.equal(renamed.status(),200,await renamed.text());
    const targetBefore=await node(target),sourceBefore=await node(source),fullBefore=await node(full);
    const path=id=>'/admin/series/'+series+'/dictionaries/words/'+id+'/edit';
    const page=await author.newPage();
    await page.goto(base+path(source));
    await page.getByRole('heading',{name:'単語：'+prefix+'-source'}).waitFor();
    await page.getByRole('textbox',{name:'綴り',exact:true}).fill(prefix+'-X');
    await page.locator('.word-meaning').nth(0).getByRole('textbox',{name:'意味・説明'}).fill('未保存の動詞');
    await page.locator('.word-meaning').nth(0).getByRole('textbox',{name:'語源の説明'}).fill('未保存の語源');
    const rejection=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname==='/api/admin/nodes/'+source);
    await page.getByRole('button',{name:'下書きを保存'}).click();
    assert.equal((await rejection).status(),409);
    await page.waitForURL(url=>url.pathname===path(target));
    await page.getByRole('alert').getByText('追加した意味・語源は未保存です。',{exact:false}).waitFor();
    assert.equal(new URL(page.url()).search,'');
    const rows=page.locator('.word-meaning');
    assert.equal(await rows.count(),6);
    const definitions=[];for(const row of await rows.all())definitions.push(await row.getByRole('textbox',{name:'意味・説明'}).inputValue());
    assert.deepEqual(definitions,['既存名詞1','既存動詞','未保存の動詞','既存名詞2','入力名詞','入力形容詞']);
    assert.equal(await rows.nth(2).getByRole('combobox',{name:'参照する言語'}).inputValue(),language);
    assert.equal(await rows.nth(2).getByRole('combobox',{name:'参照する単語'}).getAttribute('data-selected-id'),origin);
    assert.equal(await rows.nth(2).getByRole('combobox',{name:'参照する単語'}).inputValue(),prefix+'-origin');
    assert.equal(await rows.nth(2).getByRole('textbox',{name:'語源の説明'}).inputValue(),'未保存の語源');
    assert.equal(await rows.nth(4).getByRole('textbox',{name:'語源の説明'}).inputValue(),'参照なし語源');
    assert.deepEqual(await node(target),targetBefore);assert.deepEqual(await node(source),sourceBefore);
    assert.deepEqual(await publicContent(target),targetPublic);assert.deepEqual(await publicContent(source),sourcePublic);
    await page.getByRole('button',{name:'下書きを保存'}).click();
    await page.getByText('下書きを保存しました。').waitFor();
    const saved=JSON.parse((await node(target)).draft.details.meanings);
    assert.deepEqual(saved.filter(m=>targetMeanings.some(old=>old.id===m.id)),targetMeanings);
    assert.equal(saved.length,6);assert.equal(new Set(saved.map(m=>m.id)).size,6);
    assert.ok(saved.every(m=>!input.some(old=>old.id===m.id)));
    assert.deepEqual(await node(source),sourceBefore);assert.deepEqual(await publicContent(target),targetPublic);
    // Both entry paths can append to an existing list of 30.
    await page.goto(base+path(source));
    await page.getByRole('heading',{name:'単語：'+prefix+'-source'}).waitFor();
    await page.getByRole('textbox',{name:'綴り',exact:true}).fill(prefix+'-full');
    await page.locator('.word-meaning').nth(0).getByRole('textbox',{name:'意味・説明'}).fill('31件目以降の入力');
    await page.getByRole('button',{name:'下書きを保存'}).click();
    await page.waitForURL(base+path(full));
    await page.locator('.word-meaning').nth(32).waitFor();
    assert.equal(await page.locator('.word-meaning').count(),33);
    const verbRow=page.locator('.word-meaning').nth(31);
    assert.equal(await verbRow.getByRole('textbox',{name:'意味・説明'}).inputValue(),'31件目以降の入力');
    assert.equal(await verbRow.getByRole('textbox',{name:'語源の説明'}).inputValue(),'入力語源');
    assert.deepEqual(await node(source),sourceBefore);assert.deepEqual(await node(full),fullBefore);
    const createPage=await author.newPage();
    const createPath='/admin/series/'+series+'/create/word/'+language;
    await createPage.goto(base+createPath);await createPage.locator('form.create-form').waitFor();
    await createPage.getByRole('textbox',{name:'綴り'}).fill(prefix+'-full');
    await createPage.getByRole('combobox',{name:'新しい意味の品詞'}).selectOption(noun);
    await createPage.getByRole('textbox',{name:'新しい意味・説明'}).fill('作成入力の保持');
    await createPage.getByRole('button',{name:'作成',exact:true}).click();
    await createPage.waitForURL(base+path(full));
    const last=createPage.locator('.word-meaning').nth(30);
    await last.waitFor();
    assert.equal(await last.getByRole('textbox',{name:'意味・説明'}).inputValue(),'作成入力の保持');
    assert.equal(await last.locator('select').first().inputValue(),noun);
    assert.deepEqual(await node(full),fullBefore);
  } finally { await browser.close(); }
});

// LG-08: the existing Confirmed Process explicitly requires preservation when
// the source changes after submission. Exercise the real rejected mutation,
// delaying only delivery of its actual 409 to the browser.
test('LG-08: edits made while duplicate create or rename is in flight are retained', { timeout: 90_000 }, async () => {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.ok(base?.startsWith('http://127.0.0.1:'));
  const { openFixture } = await import('../tests/generated/reader-contract-driver.mjs');
  const { browser, author, anon, create, get, publish, ready } = await openFixture();
  try {
    const prefix = 'handoff-inflight-' + randomUUID();
    const series = await create('series', null, prefix);
    const noun = randomUUID();
    const language = await create('language', series, prefix + '-language', '', {
      wordClasses: JSON.stringify([{ id: noun, name: '名詞', description: '' }]),
    });
    const meaning = definition => ({ id: randomUUID(), partOfSpeechId: noun, definition, etymologies: [] });
    const target = await create('word', language, prefix + '-target', '', { meanings: JSON.stringify([meaning('target')]) });
    const source = await create('word', language, prefix + '-source', '', { meanings: JSON.stringify([meaning('source')]) });
    for (const id of [series, language, target, source]) await publish(id);
    const before = await Promise.all([get(source), get(target)]);
    const publicBefore = await Promise.all([source, target].map(async id => {
      const response = await anon.request.get(base + '/api/public/items/' + id);
      assert.equal(response.status(), 200);
      return response.json();
    }));
    for (const entry of ['create', 'rename']) {
      const creating = entry === 'create';
      const sourcePath = creating ? '/admin/series/' + series + '/create/word/' + language
        : '/admin/series/' + series + '/dictionaries/words/' + source + '/edit';
      const mutationPath = '/api/admin/nodes' + (creating ? '' : '/' + source);
      const method = creating ? 'POST' : 'PATCH';
      const page = await author.newPage();
      let release;
      const held = new Promise(resolve => { release = resolve; });
      let received;
      const receipt = new Promise(resolve => { received = resolve; });
      const writes = [];
      try {
        await page.goto(base + sourcePath);
        await ready(page);
        const title = page.getByRole('textbox', { name: '綴り', exact: true });
        const definition = creating ? page.getByRole('textbox', { name: '新しい意味・説明' })
          : page.locator('.word-meaning').first().getByRole('textbox', { name: '意味・説明' });
        const pos = creating ? page.getByRole('combobox', { name: '新しい意味の品詞' }) : null;
        await title.fill(prefix + '-target');
        if (pos) await pos.selectOption(noun);
        await definition.fill('送信時の意味');
        page.on('request', request => {
          const url = new URL(request.url());
          if (url.origin === base && url.pathname.startsWith('/api/admin/') && !['GET','HEAD','OPTIONS'].includes(request.method()))
            writes.push({ path: url.pathname, method: request.method() });
        });
        await page.route(url => url.pathname === mutationPath, async route => {
          if (route.request().method() !== method) return route.continue();
          try {
            const response = await route.fetch();
            const problem = await response.json();
            received({ status: response.status(), problem });
            await held;
            await route.fulfill({ response });
          } catch (error) {
            received({ error: String(error) });
            await route.abort().catch(() => {});
          }
        });
        await page.getByRole('button', { name: creating ? '作成' : '下書きを保存', exact: true }).click();
        const rejection = await Promise.race([receipt, new Promise(resolve => {
          const timer = setTimeout(() => resolve({ error: 'mutation did not reach server' }), 10000);
          timer.unref();
        })]);
        assert.equal(rejection.error, undefined);
        assert.equal(rejection.status, 409);
        assert.equal(rejection.problem.code, 'duplicate-spelling');
        assert.equal(rejection.problem.existingWordId, target);
        await definition.fill('応答待ちの間に追記した意味');
        release();
        const alert = page.getByRole('alert').filter({ hasText: '送信後に入力が変更されたか、意味以外の未保存変更があります。元の入力を保持しています。' });
        await alert.waitFor({ timeout: 10000 });
        assert.equal(new URL(page.url()).pathname, sourcePath);
        assert.equal(await title.inputValue(), prefix + '-target');
        assert.equal(await definition.inputValue(), '応答待ちの間に追記した意味');
        if (pos) assert.equal(await pos.inputValue(), noun);
        assert.deepEqual(writes, [{ path: mutationPath, method }]);
        assert.deepEqual(await Promise.all([get(source), get(target)]), before);
        assert.deepEqual(await Promise.all([source, target].map(async id => {
          const response = await anon.request.get(base + '/api/public/items/' + id);
          assert.equal(response.status(), 200);
          return response.json();
        })), publicBefore);
      } finally {
        release();
        await page.close();
      }
    }
  } finally { await browser.close(); }
});

// LG-08 / ED08: a failed target reload must not destroy the source buffer
// even when the first attempt to navigate back to that source also fails.
test('LG-08: secondary recovery navigation failure retains the source until retry', {timeout:90_000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {browser,author,anon,create,get,publish,ready}=await openFixture();
  try{
    const mark='handoff-recovery-'+randomUUID().slice(0,8);
    const series=await create('series',null,mark);
    const noun=randomUUID();
    const language=await create('language',series,mark+'-language','',{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}])});
    const meaning=definition=>({id:randomUUID(),partOfSpeechId:noun,definition,etymologies:[]});
    const target=await create('word',language,mark+'-target','',{meanings:JSON.stringify([meaning('target')])});
    const source=await create('word',language,mark+'-source','',{meanings:JSON.stringify([meaning('source')])});
    for(const id of [series,language,target,source])await publish(id);
    const before=await Promise.all([get(source),get(target)]);
    const publicState=async()=>Promise.all([source,target].map(async id=>{
      const response=await anon.request.get(base+'/api/public/items/'+id);
      assert.equal(response.status(),200);return response.json();
    }));
    const publicBefore=await publicState();
    const targetPath='/admin/series/'+series+'/dictionaries/words/'+target+'/edit';
    for(const entry of ['create','rename']){
      const creating=entry==='create';
      const sourcePath=creating?'/admin/series/'+series+'/create/word/'+language:'/admin/series/'+series+'/dictionaries/words/'+source+'/edit';
      const mutationPath='/api/admin/nodes'+(creating?'':'/'+source),method=creating?'POST':'PATCH';
      const page=await author.newPage();
      try{
        await page.goto(base+sourcePath);await ready(page);
        const title=page.getByRole('textbox',{name:'綴り',exact:true});
        const definition=creating?page.getByRole('textbox',{name:'新しい意味・説明'}):page.locator('.word-meaning').first().getByRole('textbox',{name:'意味・説明'});
        const pos=creating?page.getByRole('combobox',{name:'新しい意味の品詞'}):null;
        await title.fill(mark+'-target');
        if(pos)await pos.selectOption(noun);
        await definition.fill('二重障害でも保持する意味 '+entry);
        const writes=[];
        page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method()});});
        let reads=0,failedReads=0;
        await page.route(u=>u.pathname==='/api/admin/editor-context'&&u.searchParams.get('mode')==='edit'&&u.searchParams.get('id')===target,async route=>{
          reads++;
          if(reads===1)return route.continue();
          failedReads++;
          return route.fulfill({status:503,json:{message:'injected target reload failure'}});
        });
        await page.evaluate(({sourcePath,targetPath})=>{
          const router=document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router;
          window.catBlockSourceReturn=true;window.catBlockedSourceReturnCount=0;
          router.beforeEach((to,from)=>{
            if(window.catBlockSourceReturn&&from.path===targetPath&&to.path===sourcePath){
              window.catBlockedSourceReturnCount++;return false;
            }
          });
        },{sourcePath,targetPath});
        const mutation=page.waitForResponse(r=>r.request().method()===method&&new URL(r.url()).pathname===mutationPath);
        await page.getByRole('button',{name:creating?'作成':'下書きを保存',exact:true}).click();
        const rejection=await mutation;assert.equal(rejection.status(),409);
        const problem=await rejection.json();assert.equal(problem.code,'duplicate-spelling');assert.equal(problem.existingWordId,target);
        await page.waitForURL(u=>u.pathname===targetPath);
        const retry=page.getByRole('button',{name:'元の入力へ戻る・再取得',exact:true});
        await retry.waitFor({timeout:12000});
        await page.waitForFunction(()=>window.catBlockedSourceReturnCount===1);
        assert.ok(failedReads>0);
        assert.equal(new URL(page.url()).pathname,targetPath);
        assert.equal(await page.getByText('既存単語の編集に移りました',{exact:false}).count(),0);
        assert.deepEqual(writes,[{path:mutationPath,method}]);
        assert.deepEqual(await Promise.all([get(source),get(target)]),before);
        await page.evaluate(()=>{window.catBlockSourceReturn=false;});
        await retry.click();
        await page.waitForURL(u=>u.pathname===sourcePath);
        await page.waitForFunction(({titleText,definitionText,creating})=>{
          const form=document.querySelector(creating?'form.create-form':'.studio-editor form');
          return Array.from(form?.querySelectorAll('input')??[]).some(x=>x.value===titleText)&&
            Array.from(form?.querySelectorAll('textarea')??[]).some(x=>x.value===definitionText);
        },{titleText:mark+'-target',definitionText:'二重障害でも保持する意味 '+entry,creating},{timeout:12000});
        assert.equal(await title.inputValue(),mark+'-target');
        assert.equal(await definition.inputValue(),'二重障害でも保持する意味 '+entry);
        if(pos)assert.equal(await pos.inputValue(),noun);
        await page.getByRole('alert').filter({hasText:'元の入力を保持しています'}).waitFor();
        assert.equal(await retry.count(),0);
        assert.deepEqual(writes,[{path:mutationPath,method}]);
        assert.deepEqual(await Promise.all([get(source),get(target)]),before);
        assert.deepEqual(await publicState(),publicBefore);
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

// The 409 is real; a concurrent author action removes the draft-only
// collision before the editor fetches the target. Never transfer into the
// now differently spelled word or automatically replay the failed write.
test('LG-08: collision resolved after 409 stops handoff and retains the input', {timeout:90_000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {browser,author,create,get,request,ready}=await openFixture();
  try{
    const mark='handoff-cleared-'+randomUUID().slice(0,8);
    const series=await create('series',null,mark),noun=randomUUID();
    const language=await create('language',series,mark+'-language','',{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}])});
    const meaning=definition=>({id:randomUUID(),partOfSpeechId:noun,definition,etymologies:[]});
    const source=await create('word',language,mark+'-source','',{meanings:JSON.stringify([meaning('source')])});
    const sourceBefore=await get(source);
    for(const entry of ['create','rename']){
      const creating=entry==='create',spelling=mark+'-'+entry;
      const target=await create('word',language,spelling,'',{meanings:JSON.stringify([meaning('target')])});
      const original=await get(target);assert.equal(original.published,null);
      const path=creating?'/admin/series/'+series+'/create/word/'+language:'/admin/series/'+series+'/dictionaries/words/'+source+'/edit';
      const mutationPath='/api/admin/nodes'+(creating?'':'/'+source),method=creating?'POST':'PATCH';
      const page=await author.newPage();
      let release,receive;
      const held=new Promise(resolve=>{release=resolve;});
      const receipt=new Promise(resolve=>{receive=resolve;});
      try{
        await page.goto(base+path);await ready(page);
        const title=page.getByRole('textbox',{name:'綴り',exact:true});
        const definition=creating?page.getByRole('textbox',{name:'新しい意味・説明'}):page.locator('.word-meaning').first().getByRole('textbox',{name:'意味・説明'});
        if(creating)await page.getByRole('combobox',{name:'新しい意味の品詞'}).selectOption(noun);
        await title.fill(spelling);await definition.fill('保持対象 '+entry);
        const writes=[];
        page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method()});});
        await page.route(u=>u.pathname===mutationPath,async route=>{
          if(route.request().method()!==method)return route.continue();
          try{
            const response=await route.fetch();
            receive({status:response.status(),problem:await response.json()});
            await held;await route.fulfill({response});
          }catch(error){receive({error:String(error)});await route.abort().catch(()=>{});}
        });
        await page.getByRole('button',{name:creating?'作成':'下書きを保存',exact:true}).click();
        const rejection=await Promise.race([receipt,new Promise(resolve=>{
          const timer=setTimeout(()=>resolve({error:'mutation did not reach server'}),10000);timer.unref();
        })]);
        assert.equal(rejection.error,undefined);assert.equal(rejection.status,409);
        assert.equal(rejection.problem.code,'duplicate-spelling');assert.equal(rejection.problem.existingWordId,target);
        await request('PATCH','/api/admin/nodes/'+target,{expectedRevision:original.revision,content:{...original.draft,title:spelling+'-changed'}});
        const changed=await get(target);assert.equal(changed.draft.title,spelling+'-changed');
        release();
        await page.getByRole('alert').filter({hasText:'同じスペルの既存単語を確認できません。元の入力を保持しています。'}).waitFor({timeout:12000});
        assert.equal(new URL(page.url()).pathname,path);
        assert.equal(await title.inputValue(),spelling);assert.equal(await definition.inputValue(),'保持対象 '+entry);
        assert.deepEqual(writes,[{path:mutationPath,method}]);
        assert.deepEqual(await get(source),sourceBefore);assert.deepEqual(await get(target),changed);
        assert.ok(!(await request('GET','/api/admin/nodes')).some(n=>n.parentId===language&&n.draft.title===spelling));
      }finally{release();await page.close();}
    }
  }finally{await browser.close();}
});

// LG-08: a real collision is not permission to transfer to an ineligible
// target or accept malformed/foreign references from its subsequent read.
// Only the read response is fault-injected; both persisted words are real.
test('LG-08: incompatible target scope or meaning data rejects handoff without writes', {timeout:120_000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {browser,author,anon,create,get,request,publish,ready}=await openFixture();
  try{
    const mark='handoff-invalid-'+randomUUID().slice(0,8);
    const series=await create('series',null,mark),otherSeries=await create('series',null,mark+'-other');
    const noun=randomUUID(),otherNoun=randomUUID();
    const language=await create('language',series,mark+'-lang','',{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}])});
    const otherLanguage=await create('language',series,mark+'-other-lang','',{wordClasses:JSON.stringify([{id:otherNoun,name:'名詞',description:''}])});
    const foreignLanguage=await create('language',otherSeries,mark+'-foreign-lang','',{wordClasses:JSON.stringify([{id:otherNoun,name:'名詞',description:''}])});
    const meaning=(definition,pos=noun)=>({id:randomUUID(),partOfSpeechId:pos,definition,etymologies:[]});
    const foreignWord=await create('word',foreignLanguage,mark+'-foreign','',{meanings:JSON.stringify([meaning('foreign',otherNoun)])});
    const target=await create('word',language,mark+'-target','',{meanings:JSON.stringify([meaning('target')])});
    const source=await create('word',language,mark+'-source','',{meanings:JSON.stringify([meaning('source')])});
    for(const id of [series,language,target,source])await publish(id);
    const before=await Promise.all([get(source),get(target)]);
    const publicState=async()=>Promise.all([source,target].map(async id=>{
      const response=await anon.request.get(base+'/api/public/items/'+id);
      assert.equal(response.status(),200);return response.json();
    }));
    const publishedBefore=await publicState();
    const conditions=['wrong-language','wrong-series','malformed-meanings','unknown-pos','foreign-origin'];
    for(const entry of ['create','rename'])for(const condition of conditions){
      const creating=entry==='create',path=creating?'/admin/series/'+series+'/create/word/'+language:'/admin/series/'+series+'/dictionaries/words/'+source+'/edit';
      const mutationPath='/api/admin/nodes'+(creating?'':'/'+source),method=creating?'POST':'PATCH';
      const page=await author.newPage();
      try{
        await page.goto(base+path);await ready(page);
        const title=page.getByRole('textbox',{name:'綴り',exact:true});
        const definition=creating?page.getByRole('textbox',{name:'新しい意味・説明'}):page.locator('.word-meaning').first().getByRole('textbox',{name:'意味・説明'});
        const pos=creating?page.getByRole('combobox',{name:'新しい意味の品詞'}):null;
        if(pos)await pos.selectOption(noun);
        const input='保持 '+entry+' '+condition;
        await title.fill(mark+'-target');await definition.fill(input);
        const writes=[];
        page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method()});});
        let faults=0;
        await page.route(u=>u.pathname==='/api/admin/editor-context'&&u.searchParams.get('mode')==='edit'&&u.searchParams.get('id')===target,async route=>{
          const response=await route.fetch();assert.ok(response.ok());
          const rows=await response.json();assert.ok(rows.some(n=>n.id===target));assert.ok(rows.some(n=>n.id===language));
          const altered=rows.map(n=>{
            if(condition==='wrong-series'&&n.id===language)return {...n,parentId:otherSeries};
            if(n.id!==target)return n;
            if(condition==='wrong-language')return {...n,parentId:otherLanguage};
            if(condition==='wrong-series')return n;
            const values=JSON.parse(n.draft.details.meanings);
            if(condition==='unknown-pos')values[0].partOfSpeechId=otherNoun;
            if(condition==='foreign-origin')values[0].etymologies=[{id:randomUUID(),languageId:foreignLanguage,wordId:foreignWord,note:'foreign origin'}];
            return {...n,draft:{...n.draft,details:{...n.draft.details,meanings:condition==='malformed-meanings'?'[':JSON.stringify(values)}}};
          });
          faults++;await route.fulfill({response,json:altered});
        });
        const mutation=page.waitForResponse(r=>r.request().method()===method&&new URL(r.url()).pathname===mutationPath);
        await page.getByRole('button',{name:creating?'作成':'下書きを保存',exact:true}).click();
        const rejected=await mutation;assert.equal(rejected.status(),409);
        const problem=await rejected.json();assert.equal(problem.code,'duplicate-spelling');assert.equal(problem.existingWordId,target);
        const scopeFailure=condition==='wrong-language'||condition==='wrong-series';
        const message=scopeFailure?'同じスペルの既存単語を確認できません。元の入力を保持しています。再取得してください。':'品詞・意味・語源の入力または参照が不正なため、引継ぎできません。元の入力を保持しています。';
        await page.getByRole('alert').filter({hasText:message}).waitFor({timeout:12000});
        assert.equal(faults,1,entry+' '+condition);
        assert.equal(new URL(page.url()).pathname,path);
        assert.equal(await title.inputValue(),mark+'-target');assert.equal(await definition.inputValue(),input);
        if(pos)assert.equal(await pos.inputValue(),noun);
        assert.deepEqual(writes,[{path:mutationPath,method}]);
        assert.deepEqual(await Promise.all([get(source),get(target)]),before);
        assert.deepEqual(await publicState(),publishedBefore);
        const sameLanguage=(await request('GET','/api/admin/nodes')).filter(n=>n.parentId===language&&n.kind==='word').map(n=>n.id).sort();
        assert.deepEqual(sameLanguage,[source,target].sort());
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

// LG-08/LG-11: no meaning is a legal input, whereas other unsaved source
// fields must never be silently discarded during a word handoff.
test('LG-08: empty meanings transfer nothing and an edited definition is handed off without saving', {timeout:90000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {browser,author,anon,create,get,request,publish,ready}=await openFixture();
  try{
    const mark='handoff-empty-'+randomUUID().slice(0,8),noun=randomUUID();
    const series=await create('series',null,mark);
    const language=await create('language',series,mark+'-lang','',{wordClasses:JSON.stringify([{id:noun,name:'名詞',description:''}])});
    const meaning=definition=>({id:randomUUID(),partOfSpeechId:noun,definition,etymologies:[]});
    const target=await create('word',language,mark+'-target','',{meanings:JSON.stringify([meaning('existing meaning')])});
    const empty=await create('word',language,mark+'-empty','',{meanings:'[]'});
    const source=await create('word',language,mark+'-source','',{meanings:JSON.stringify([meaning('source meaning')])});
    for(const id of [series,language,target,empty,source])await publish(id);
    const ids=[target,empty,source],before=await Promise.all(ids.map(get));
    const publicState=async()=>Promise.all(ids.map(async id=>{
      const response=await anon.request.get(base+'/api/public/items/'+id);
      assert.equal(response.status(),200);return response.json();
    }));
    const publishedBefore=await publicState();
    const targetPath='/admin/series/'+series+'/dictionaries/words/'+target+'/edit';
    for(const mode of ['create-empty','rename-empty','rename-other']){
      const creating=mode==='create-empty',other=mode==='rename-other',sourceId=other?source:empty;
      const path=creating?'/admin/series/'+series+'/create/word/'+language:'/admin/series/'+series+'/dictionaries/words/'+sourceId+'/edit';
      const mutationPath='/api/admin/nodes'+(creating?'':'/'+sourceId),method=creating?'POST':'PATCH';
      const page=await author.newPage();
      try{
        await page.goto(base+path);await ready(page);
        const title=page.getByRole('textbox',{name:'綴り',exact:true});
        await title.fill(mark+'-target');
        assert.equal(await page.locator('.studio-editor form textarea[data-field="body"]').count(),0);
        if(other)await page.locator('.word-meaning').first().getByRole('textbox',{name:'意味・説明'}).fill('未保存の意味');
        const writes=[];
        page.on('request',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push({path:u.pathname,method:r.method()});});
        const mutation=page.waitForResponse(r=>r.request().method()===method&&new URL(r.url()).pathname===mutationPath);
        await page.getByRole('button',{name:creating?'作成':'下書きを保存',exact:true}).click();
        const rejected=await mutation;assert.equal(rejected.status(),409);
        const problem=await rejected.json();assert.equal(problem.code,'duplicate-spelling');assert.equal(problem.existingWordId,target);
        await page.waitForURL(u=>u.pathname===targetPath);
        if(!other)await page.getByRole('alert').filter({hasText:'追加する意味はありません。'}).waitFor({timeout:12000});
        assert.equal(await page.getByRole('textbox',{name:'綴り',exact:true}).inputValue(),mark+'-target');
        const rows=page.locator('.word-meanings > section.word-meaning');
        assert.equal(await rows.count(),other?2:1);
        const values=await rows.getByRole('textbox',{name:'意味・説明'}).evaluateAll(fields=>fields.map(f=>f.value));
        assert.deepEqual(values.sort(),other?['existing meaning','未保存の意味']:['existing meaning']);
        assert.equal(await rows.first().locator('select').first().inputValue(),noun);
        assert.deepEqual(writes,[{path:mutationPath,method}]);
        assert.deepEqual(await Promise.all(ids.map(get)),before);
        assert.deepEqual(await publicState(),publishedBefore);
        assert.deepEqual((await request('GET','/api/admin/nodes')).filter(n=>n.parentId===language&&n.kind==='word').map(n=>n.id).sort(),[...ids].sort());
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

test('W09 N08: initial word creation and a collision keep multiple senses, language-bound references and free origins', {timeout:60000}, async()=>{
  const {browser,author,anon,create,get,ready}=await openFixture();
  try {
    const series=await create('series',null,'New words '+randomUUID());
    const noun=randomUUID(),verb=randomUUID();
    const language=await create('language',series,'First','private description',{
      characters:JSON.stringify([{id:randomUUID(),glyph:'a',pronunciation:'a',canStart:true,canEnd:true,nextIds:[]}]),
      wordClasses:JSON.stringify([{id:noun,name:'noun',description:''},{id:verb,name:'verb',description:''}]),
    });
    const other=await create('language',series,'Second');
    const ref=await create('word',other,'source','',{meanings:'[]'});
    const page=await author.newPage();
    await page.setViewportSize({width:390,height:844});
    const root=base+'/admin/series/'+series;
    const form=page.locator('form.create-form');
    const rows=form.locator('.word-meaning');
    const submit=form.locator('button[type="submit"]');
    const spelling='bbb';
    let created;
    for(const collision of [false,true]){
      await page.goto(root+'/create/word/'+language);
      await ready(page);await form.waitFor();
      assert.equal(await rows.count(),1);
      await form.locator('input[data-field="title"]').fill(spelling);
      await form.locator('.spelling-warnings li').waitFor({timeout:5000});
      const first=rows.first();
      await first.locator('select').first().selectOption(noun);
      const firstText=collision?'additional A':'meaning A';
      await first.locator('textarea').first().fill(firstText);
      await first.getByRole('button',{name:/意味 1 - 語源を追加$/}).first().click();
      const origin=first.locator('.word-origin').first();
      await origin.locator('select').first().selectOption(other);
      const word=origin.getByRole('combobox',{name:'参照する単語'});
      await word.fill('our');
      const match=origin.getByRole('option',{name:'source',exact:true});
      await match.waitFor();
      await word.dispatchEvent('compositionstart');
      await word.dispatchEvent('keydown',{key:'Enter',isComposing:true});
      await word.dispatchEvent('compositionend');
      assert.equal(await word.getAttribute('data-selected-id'),null);
      await word.press('Escape');
      assert.equal(await word.inputValue(),'');
      await word.fill('our');
      await word.press('ArrowDown');
      await word.press('Enter');
      assert.equal(await word.getAttribute('data-selected-id'),ref);
      await word.fill('other');
      await word.press('Escape');
      assert.equal(await word.inputValue(),'source');
      await origin.locator('textarea').fill('source sense');
      await first.getByRole('button',{name:/意味 1 - 語源を追加$/}).last().click();
      await first.locator('.word-origin').last().locator('textarea').fill('free origin');
      await form.getByRole('button',{name:'意味を追加',exact:true}).last().click();
      const second=rows.nth(1);
      await second.locator('textarea').first().fill(collision?'additional B':'meaning B');
      await submit.click();
      assert.equal(await second.locator('select').first().getAttribute('aria-invalid'),'true');
      await second.locator('select').first().selectOption(verb);
      const received=page.waitForResponse(r=>r.url()===base+'/api/admin/nodes'&&r.request().method()==='POST');
      await submit.click();
      const response=await received;
      assert.equal(response.status(),collision?409:201,await response.text());
      if(!collision) created=await get((await response.json()).id);
      await page.waitForURL(root+'/dictionaries/words/'+created.id+'/edit');
      const edit=page.locator('.word-meaning');
      await edit.nth(collision?3:1).waitFor();
      assert.equal(await edit.count(),collision?4:2);
      assert.deepEqual(await edit.evaluateAll(nodes=>nodes.map(row=>row.querySelector('textarea').value)),
        collision?['meaning A','additional A','meaning B','additional B']:['meaning A','meaning B']);
      assert.equal(await edit.nth(collision?1:0).locator('.word-origin').first().getByRole('combobox',{name:'参照する単語'}).getAttribute('data-selected-id'),ref);
      assert.equal(await edit.nth(collision?1:0).locator('.word-origin').last().locator('textarea').inputValue(),'free origin');
      const saved=JSON.parse(created.draft.details.meanings);
      assert.deepEqual(saved.map(m=>[m.partOfSpeechId,m.definition]),[[noun,'meaning A'],[verb,'meaning B']]);
      assert.deepEqual(saved[0].etymologies.map(o=>[o.wordId,o.note]),[[ref,'source sense'],[undefined,'free origin']]);
      assert.deepEqual(await get(created.id),created);
      assert.equal((await anon.request.get(base+'/api/public/items/'+created.id)).status(),404);
    }
  }finally{await browser.close();}
});

test('W09 N08: word input reads only the requested rules or origin labels from an authorized series',async()=>{
  const {browser,author,anon,create}=await openFixture();
  try{
    const series=await create('series',null,'Scope '+randomUUID());
    const language=await create('language',series,'Language','not exposed',{characters:'[]',wordClasses:'[]'});
    const word=await create('word',language,'word','',{meanings:'[]'});
    const foreign=await create('series',null,'Foreign '+randomUUID());
    const path=(s,id,part)=>base+'/api/admin/series/'+s+'/languages/'+id+'/word-input/'+part;
    for(const part of ['characters','origins']){
      const url=path(series,language,part);
      const response=await author.request.get(url);
      assert.equal(response.status(),200);
      assert.equal(response.headers()['cache-control'],'no-store');
      const result=await response.json();
      if(part==='characters')assert.deepEqual(result,{characters:'[]'});
      else assert.deepEqual(result.origins.sort((a,b)=>a.title.localeCompare(b.title)),[
        {id:language,parentId:series,title:'Language'},{id:word,parentId:language,title:'word'}]);
      assert.equal((await anon.request.get(url)).status(),401);
      for(const denied of [path(foreign,language,part),path(series,word,part),path(series,randomUUID(),part)]){
        assert.equal((await author.request.get(denied)).status(),404);
      }
    }
  }finally{await browser.close();}
});

test('W09 N08: successful creation carries edits entered in flight into the unsaved word, then locks only the final collision transition', {timeout:45000},async()=>{
  const {browser,author,create,get,ready}=await openFixture();
  try{
    const series=await create('series',null,'Pending '+randomUUID());
    const pos=randomUUID();
    const language=await create('language',series,'Language','',{characters:'[]',wordClasses:JSON.stringify([{id:pos,name:'noun',description:''}])});
    const root=base+'/admin/series/'+series;
    const page=await author.newPage();
    const form=page.locator('form.create-form');
    const title=form.locator('input[data-field="title"]');
    const first=form.locator('.word-meaning').first();
    const open=async()=>{
      await page.goto(root+'/create/word/'+language);
      await ready(page);
      await title.fill('original');
      await first.locator('select').first().selectOption(pos);
      await first.locator('textarea').first().fill('sent');
    };
    await open();
    const done=Promise.withResolvers(),release=Promise.withResolvers();
    await page.route('**/api/admin/nodes',async route=>{
      const response=await route.fetch();
      done.resolve(await response.json());
      await release.promise;
      await route.fulfill({response});
    },{times:1});
    await form.locator('button[type="submit"]').click();
    const {id}=await done.promise;
    const entering=Promise.withResolvers(),openEditor=Promise.withResolvers();
    await page.route('**/api/auth/me',async route=>{
      entering.resolve();
      await openEditor.promise;
      await route.continue();
    },{times:1});
    try{
      await title.fill('still typing');
      await first.locator('textarea').first().fill('unsaved');
      await first.getByRole('button',{name:/意味 1 - 語源を追加$/}).first().click();
      await first.locator('.word-origin textarea').fill('late origin');
    }finally{release.resolve();}
    const path=root+'/dictionaries/words/'+id+'/edit';
    await entering.promise;
    try{
      assert.equal(await page.locator('.studio-editor').evaluate(el=>el.inert),true);
    }finally{openEditor.resolve();}
    await page.waitForURL(path);
    const edit=page.locator('.studio-editor form');
    await edit.locator('.word-meaning').first().waitFor();
    assert.equal(await edit.locator('input[data-field="title"]').inputValue(),'still typing');
    assert.equal(await edit.locator('.word-meaning textarea').first().inputValue(),'unsaved');
    assert.equal(await edit.locator('.word-origin textarea').inputValue(),'late origin');
    const saved=await get(id);
    assert.equal(saved.draft.title,'original');
    assert.equal(saved.revision,1);
    assert.equal(JSON.parse(saved.draft.details.meanings)[0].definition,'sent');
    await open();
    const auth=Promise.withResolvers(),proceed=Promise.withResolvers();
    await page.route('**/api/auth/me',async route=>{
      auth.resolve();
      await proceed.promise;
      await route.continue();
    },{times:1});
    await form.locator('button[type="submit"]').click();
    await auth.promise;
    try{
      assert.equal(await first.evaluate(el=>!!el.closest('[inert]')),true);
    }finally{proceed.resolve();}
    await page.waitForURL(path);
    await edit.locator('.word-meaning').nth(1).waitFor();
    assert.deepEqual(await get(id),saved);
  }finally{await browser.close();}
});

test('W09 N08: lost readback protects new edits and reopens the created word without reposting', {timeout:45000},async()=>{
  const {browser,author,create,get,ready}=await openFixture();
  try{
    const series=await create('series',null,'Recovery '+randomUUID());
    const language=await create('language',series,'Language','',{characters:'[]',wordClasses:'[]'});
    const root=base+'/admin/series/'+series;
    const page=await author.newPage();
    await page.goto(root+'/create/word/'+language);await ready(page);
    const form=page.locator('form.create-form');
    const title=form.locator('input[data-field="title"]');
    await title.fill('sent');
    const done=Promise.withResolvers(),release=Promise.withResolvers();
    await page.route('**/api/admin/nodes',async route=>{
      const response=await route.fetch();
      done.resolve(await response.json());
      await release.promise;
      await route.fulfill({response});
    },{times:1});
    const unavailable=route=>route.fulfill({status:503,json:{}});
    await page.route('**/api/admin/editor-context?*',unavailable);
    await form.locator('button[type="submit"]').click();
    const {id}=await done.promise;
    try{await title.fill('typing');}finally{release.resolve();}
    const reopen=page.getByRole('link',{name:'作成済みの下書きを開く'});
    await reopen.waitFor();
    assert.equal(await page.evaluate(()=>window.dispatchEvent(new Event('beforeunload',{cancelable:true}))),false);
    await page.route('**/editor-entry/word/'+id,unavailable);
    await page.unroute('**/api/admin/editor-context?*',unavailable);
    await reopen.press('Enter');
    await page.waitForURL(root+'/dictionaries/words/'+id+'/edit');
    await page.getByText(/送信後に入力した変更は未保存/).waitFor();
    assert.equal(await page.locator('.studio-editor form input[data-field="title"]').inputValue(),'typing');
    assert.equal((await get(id)).draft.title,'sent');
  }finally{await browser.close();}
});

test('C33-3: composing an origin never implicitly creates the word or changes the reference', {timeout:60000},async()=>{
  const {browser,author,create,ready,request,get}=await openFixture();
  try {
    const series=await create('series',null,'IME-'+randomUUID());
    const noun=randomUUID();
    const language=await create('language',series,'Target','',{
      wordClasses:JSON.stringify([{id:noun,name:'noun',description:''}]),
    });
    const other=await create('language',series,'Source');
    const spelling='語源'+('long-spelling-かな'.repeat(5));
    const id=await create('word',other,spelling,'',{meanings:'[]'});
    const page=await author.newPage();
    await page.setViewportSize({width:320,height:650});
    const cdp=await author.newCDPSession(page);
    const writes=[];
    page.on('request',req=>{if(req.method()!=='GET'&&new URL(req.url()).pathname.startsWith('/api/admin/'))writes.push(req.method());});
    const path=base+'/admin/series/'+series+'/create/word/'+language;
    await page.goto(path);await ready(page);
    const form=page.locator('form.create-form');
    await form.locator('input[data-field=title]').fill('original');
    const meaning=form.locator('.word-meaning').first();
    await meaning.locator('select').first().selectOption(noun);
    await meaning.locator('textarea[data-field=description]').fill('意味を維持');
    await form.getByRole('button',{name:/語源を追加$/}).first().click();
    const origin=form.locator('.origin-fields').first();
    await origin.locator('select').selectOption(other);
    const note=origin.locator('textarea');
    await note.fill('説明を維持');
    const word=origin.getByRole('combobox',{name:'参照する単語'});
    await word.focus();
    // dispatchEvent alone cannot exercise the default implicit submit in Chromium.
    await page.evaluate(()=>{
      window.originEvents={composing:false,submits:0};
      document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.isComposing)window.originEvents.composing=true;},true);
      document.addEventListener('submit',()=>window.originEvents.submits++,true);
    });
    await cdp.send('Input.imeSetComposition',{text:'語源',selectionStart:2,selectionEnd:2});
    await word.press('ArrowDown');await word.press('Enter');
    assert.deepEqual(await page.evaluate(()=>window.originEvents),{composing:true,submits:0});
    assert.equal(await word.getAttribute('data-selected-id'),null);
    assert.equal(await word.evaluate(el=>el===document.activeElement),true);
    await cdp.send('Input.insertText',{text:'語源'});
    await word.press('ArrowDown');await word.press('Enter');
    assert.equal(await word.getAttribute('data-selected-id'),id);
    assert.equal(await word.inputValue(),spelling);
    assert.equal(await note.inputValue(),'説明を維持');
    assert.equal(await origin.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),3);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await origin.locator('.candidate-field button').click();
    assert.equal(await word.getAttribute('data-selected-id'),null);
    assert.equal(await note.inputValue(),'説明を維持');
    assert.equal(await page.evaluate(()=>window.originEvents.submits),0);
    assert.equal(await form.locator('input[data-field=title]').inputValue(),'original');
    assert.equal(await meaning.locator('textarea[data-field=description]').inputValue(),'意味を維持');
    assert.equal(page.url(),path);
    assert.deepEqual(writes,[]);
    assert.equal((await request('GET','/api/admin/nodes')).some(n=>n.kind==='word'&&n.parentId===language),false);
    // The same valid draft must be persisted exactly once by the explicit action.
    const created=page.waitForResponse(r=>r.url()===base+'/api/admin/nodes'&&r.request().method()==='POST');
    await form.locator('button[type=submit]').click();
    const response=await created;
    assert.equal(response.status(),201,await response.text());
    const saved=await get((await response.json()).id);
    const [sense]=JSON.parse(saved.draft.details.meanings);
    assert.equal(saved.draft.title,'original');
    assert.equal(sense.partOfSpeechId,noun);
    assert.equal(sense.definition,'意味を維持');
    assert.deepEqual(sense.etymologies.map(o=>[o.languageId,o.wordId,o.note]),[[other,undefined,'説明を維持']]);
    assert.deepEqual(writes,['POST']);
  }finally{await browser.close();}
});
