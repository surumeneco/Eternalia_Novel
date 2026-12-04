/** LG-08 / #209: disposable PostgreSQL + real HTTP/Nuxt editor. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('LG-08: rename collision transfers all meanings without saving either word; capacity failure retains input', { timeout: 90_000 }, async () => {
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
    await page.getByRole('textbox',{name:'名称・見出し',exact:true}).fill(prefix+'-X');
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
    assert.equal(await rows.nth(2).getByRole('combobox',{name:'参照する単語'}).inputValue(),origin);
    assert.equal(await rows.nth(2).getByRole('textbox',{name:'語源の説明'}).inputValue(),'未保存の語源');
    assert.equal(await rows.nth(4).getByRole('textbox',{name:'語源の説明'}).inputValue(),'参照なし語源');
    assert.deepEqual(await node(target),targetBefore);assert.deepEqual(await node(source),sourceBefore);
    assert.deepEqual(await publicContent(target),targetPublic);assert.deepEqual(await publicContent(source),sourcePublic);
    await page.getByRole('button',{name:'下書きを保存'}).click();
    await page.getByText('下書きを保存しました。公開版は変更されていません。').waitFor();
    const saved=JSON.parse((await node(target)).draft.details.meanings);
    assert.deepEqual(saved.filter(m=>targetMeanings.some(old=>old.id===m.id)),targetMeanings);
    assert.equal(saved.length,6);assert.equal(new Set(saved.map(m=>m.id)).size,6);
    assert.ok(saved.every(m=>!input.some(old=>old.id===m.id)));
    assert.deepEqual(await node(source),sourceBefore);assert.deepEqual(await publicContent(target),targetPublic);
    // Failure in each entry path leaves the actual original form intact.
    await page.goto(base+path(source));
    await page.getByRole('heading',{name:'単語：'+prefix+'-source'}).waitFor();
    await page.getByRole('textbox',{name:'名称・見出し',exact:true}).fill(prefix+'-full');
    await page.locator('.word-meaning').nth(0).getByRole('textbox',{name:'意味・説明'}).fill('上限超過でも保持');
    await page.getByRole('button',{name:'下書きを保存'}).click();
    await page.getByRole('alert').getByText('合計30件を超えるため',{exact:false}).waitFor();
    assert.equal(new URL(page.url()).pathname,path(source));
    assert.equal(await page.getByRole('textbox',{name:'名称・見出し',exact:true}).inputValue(),prefix+'-full');
    assert.equal(await page.locator('.word-meaning').nth(0).getByRole('textbox',{name:'意味・説明'}).inputValue(),'上限超過でも保持');
    assert.equal(await page.locator('.word-meaning').nth(0).getByRole('textbox',{name:'語源の説明'}).inputValue(),'入力語源');
    assert.deepEqual(await node(source),sourceBefore);assert.deepEqual(await node(full),fullBefore);
    const createPage=await author.newPage();
    const createPath='/admin/series/'+series+'/create/word/'+language;
    await createPage.goto(base+createPath);await createPage.locator('form.create-form').waitFor();
    await createPage.getByRole('textbox',{name:'タイトル'}).fill(prefix+'-full');
    await createPage.getByRole('combobox',{name:'新しい意味の品詞'}).selectOption(noun);
    await createPage.getByRole('textbox',{name:'新しい意味・説明'}).fill('作成入力の保持');
    await createPage.getByRole('button',{name:'作成',exact:true}).click();
    await createPage.getByRole('alert').getByText('合計30件を超えるため',{exact:false}).waitFor();
    assert.equal(new URL(createPage.url()).pathname,createPath);
    assert.equal(await createPage.getByRole('textbox',{name:'タイトル'}).inputValue(),prefix+'-full');
    assert.equal(await createPage.getByRole('combobox',{name:'新しい意味の品詞'}).inputValue(),noun);
    assert.equal(await createPage.getByRole('textbox',{name:'新しい意味・説明'}).inputValue(),'作成入力の保持');
    assert.deepEqual(await node(full),fullBefore);
  } finally { await browser.close(); }
});
