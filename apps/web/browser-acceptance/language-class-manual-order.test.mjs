import { adminEditorUrl } from './admin-editor-url.mjs';
/**
 * LG-05 / DICT-03–04: author orders a language's POS master independently of
 * reader word spelling. Real Nuxt/Nest/PostgreSQL and headless Chromium.
 * Synthetic author session and disposable DB, not real Discord acceptance.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('LG-05: POS master starts in creation order, supports adjacent moves, and publishes only explicitly', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback HTTP required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-pos-master-order';
    const entries = ['名詞', '動詞', '形容詞'].map(name => ({
      id: randomUUID(), name, description: name + 'の説明',
    }));
    const asNames = rows => rows.map(entry => entry.name);
    async function nodes() {
      const r = await author.request.get(base + '/api/admin/nodes');
      assert.equal(r.status(), 200, await r.text());
      return r.json();
    }
    async function getNode(id) {
      const entry = (await nodes()).find(n => n.id === id);
      assert.ok(entry, 'missing author node ' + id);
      return entry;
    }
    async function create(kind, parentId, title, details = {}) {
      const r = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details } },
      });
      assert.equal(r.status(), 201, await r.text());
      return (await r.json()).id;
    }
    async function publish(id) {
      const r = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: (await getNode(id)).revision },
      });
      assert.equal(r.status(), 200, await r.text());
    }
    async function publicClasses(id) {
      const r = await reader.request.get(base + '/api/public/items/' + id);
      assert.equal(r.status(), 200, await r.text());
      const item = await r.json();
      return JSON.parse(item.content.details.wordClasses);
    }
    const series = await create('series', null, prefix + '-series');
    const langName = prefix + '-language';
    const languageId = await create('language', series, langName, {
      characters: '[]', wordClasses: JSON.stringify(entries),
    });
    await publish(series);
    await publish(languageId);
    assert.deepEqual(await publicClasses(languageId), entries, 'creation order must be preserved in first published master');

    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, languageId));
    await page.getByRole('heading', { name: '言語：' + langName }).waitFor();
    const master = page.locator('.language-structure > fieldset').nth(1);
    const names = () => master.locator('.symbol-entry input[data-field="class-name"]').evaluateAll(inputs => inputs.map(input => input.value));
    assert.deepEqual(await names(), ['名詞', '動詞', '形容詞']);
    assert.equal(await page.getByRole('button', { name: '名詞を上へ移動' }).isDisabled(), true);
    assert.equal(await page.getByRole('button', { name: '形容詞を下へ移動' }).isDisabled(), true);
    await page.getByRole('button', { name: '動詞を上へ移動' }).click();
    assert.deepEqual(await names(), ['動詞', '名詞', '形容詞']);
    await page.getByRole('button', { name: '動詞を下へ移動' }).click();
    assert.deepEqual(await names(), ['名詞', '動詞', '形容詞']);
    await page.getByRole('button', { name: '動詞を上へ移動' }).click();
    assert.deepEqual(await names(), ['動詞', '名詞', '形容詞']);
    const expected = [entries[1], entries[0], entries[2]];
    assert.deepEqual(await publicClasses(languageId), entries, 'unsaved order must not affect public master');

    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    const saved = await getNode(languageId);
    assert.deepEqual(JSON.parse(saved.draft.details.wordClasses), expected,
      'draft save must preserve manual order and exact IDs/descriptions');
    assert.deepEqual(await publicClasses(languageId), entries,
      'draft save alone must not change published master');
    await page.reload();
    await page.getByRole('heading', { name: '言語：' + langName }).waitFor();
    assert.deepEqual(await names(), ['動詞', '名詞', '形容詞'], 'manual order must survive reload');

    await publish(languageId);
    assert.deepEqual(await publicClasses(languageId), expected,
      'explicit publication must expose exact draft order and original IDs');
    await page.close();
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

/** LG-11: language characters and word meaning/etymology collections are
 * independently ordered by the author, using real editors and public reads. */
test('LG-11: manual character, meaning and etymology order preserves IDs, payloads, ownership and publication separation', { timeout: 120_000 }, async () => {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
  const browser = await chromium.launch({ headless: true });
  const author = await browser.newContext({ viewport: { width: 320, height: 844 } });
  const reader = await browser.newContext({ viewport: { width: 320, height: 844 } });
  await author.addCookies([{ name:'eternalia_author', value:fixture.authorToken, url:base, httpOnly:true, sameSite:'Lax' }]);
  const prefix = fixture.prefix+'-collection-order-'+randomUUID().slice(0,8);
  let series;
  async function node(id) {
    const r=await author.request.get(base+'/api/admin/nodes');
    assert.equal(r.status(),200,await r.text());
    const n=(await r.json()).find(item=>item.id===id);assert.ok(n,id);return n;
  }
  async function create(kind,parentId,title,details={}) {
    const r=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body:'',details}}});
    assert.equal(r.status(),201,await r.text());return (await r.json()).id;
  }
  async function publish(id) {
    const r=await author.request.post(base+'/api/admin/nodes/'+id+'/publish',{headers:{Origin:base},data:{expectedRevision:(await node(id)).revision}});
    assert.equal(r.status(),200,await r.text());
  }
  async function publicDetails(id) {
    const r=await reader.request.get(base+'/api/public/items/'+id);assert.equal(r.status(),200,await r.text());return (await r.json()).content.details;
  }
  const parse=(raw)=>JSON.parse(raw);
  const comparableMeanings=raw=>parse(raw).map(({id,partOfSpeechId,definition,etymologies})=>({id,partOfSpeechId,definition,etymologies:etymologies.map(({id,languageId,wordId,note})=>({id,languageId,wordId,note}))}));
  async function save(page) {
    await page.getByRole('button',{name:'下書きを保存',exact:true}).click();
    await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
  }
  try {
    const ids=[randomUUID(),randomUUID(),randomUUID()];
    const characters=['z','a','b'].map((glyph,i)=>({id:ids[i],glyph,pronunciation:'sound-'+i,canStart:i!==1,canEnd:i!==2,nextIds:[ids[(i+1)%3]]}));
    const classes=['名詞','動詞'].map(name=>({id:randomUUID(),name,description:name+'の説明'}));
    series=await create('series',null,prefix+'-series');
    const language=await create('language',series,prefix+'-language',{characters:JSON.stringify(characters),wordClasses:JSON.stringify(classes)});
    const sourceWords=[];
    for(const title of ['a','b'])sourceWords.push(await create('word',language,title,{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:classes[0].id,definition:'source '+title,etymologies:[]}])}));
    const origins=(index)=>sourceWords.map((wordId,i)=>({id:randomUUID(),languageId:language,wordId,note:'語源-'+index+'-'+i}));
    const meanings=['風','漂う','自由'].map((definition,i)=>({id:randomUUID(),partOfSpeechId:classes[i%2].id,definition,etymologies:origins(i)}));
    const word=await create('word',language,'z',{meanings:JSON.stringify(meanings)});
    for(const id of [series,language,...sourceWords,word])await publish(id);
    const initialLanguage=await node(language),initialWord=await node(word);
    assert.deepEqual(parse((await publicDetails(language)).characters),characters);
    assert.deepEqual(comparableMeanings((await publicDetails(word)).meanings),meanings);
    const page=await author.newPage();
    const readerPage=await reader.newPage();
    const editRoot=base+'/admin/series/'+series+'/dictionaries';
    const publicRoot=base+'/series/'+series+'/dictionaries/'+language;
    await page.goto(editRoot+'/languages/'+language+'/edit');
    const symbols=page.locator('.language-structure > fieldset').first().locator('.symbol-entry');
    await symbols.first().waitFor();
    const glyphs=()=>symbols.locator('input[data-field="glyph"]').evaluateAll(els=>els.map(el=>el.value));
    const moveUp=row=>row.locator('.adjacent-order-actions').first().getByRole('button',{name:/を上へ移動$/});
    const moveDown=row=>row.locator('.adjacent-order-actions').first().getByRole('button',{name:/を下へ移動$/});
    assert.deepEqual(await glyphs(),['z','a','b']);
    assert.equal(await moveUp(symbols.first()).isDisabled(),true);
    assert.equal(await moveDown(symbols.last()).isDisabled(),true);
    await moveUp(symbols.nth(1)).focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await glyphs(),['a','z','b']);
    await page.waitForFunction(()=>document.querySelector('.language-structure > fieldset .symbol-entry')?.contains(document.activeElement));
    const expectedCharacters=[characters[1],characters[0],characters[2]];
    assert.deepEqual((await node(language)).draft,initialLanguage.draft,'move alone must not write draft');
    assert.deepEqual(parse((await publicDetails(language)).characters),characters);
    await save(page);
    assert.deepEqual(parse((await node(language)).draft.details.characters),expectedCharacters);
    assert.deepEqual(parse((await node(language)).draft.details.wordClasses),classes);
    assert.deepEqual(parse((await publicDetails(language)).characters),characters,'draft order is private');
    await page.reload();await symbols.first().waitFor();
    assert.deepEqual(await glyphs(),['a','z','b']);
    await publish(language);
    await readerPage.goto(publicRoot+'/details');
    const publicGlyphs=readerPage.locator('.language-table tbody th[scope="row"]');
    await publicGlyphs.first().waitFor();
    assert.deepEqual(await publicGlyphs.allTextContents(),['1 a','2 z','3 b']);
    assert.deepEqual(parse((await publicDetails(language)).characters),expectedCharacters);
    // Word editor: move one whole meaning, then one of its nested origins.
    await page.goto(editRoot+'/words/'+word+'/edit');
    const rows=page.locator('.word-meanings > .word-meaning');
    await rows.first().waitFor();
    const definitions=()=>rows.locator('textarea[data-field="description"]').evaluateAll(els=>els.map(el=>el.value));
    const originRows=row=>row.locator('.word-origin');
    const notes=row=>originRows(row).locator('textarea[data-field="origin-note"]').evaluateAll(els=>els.map(el=>el.value));
    assert.deepEqual(await definitions(),['風','漂う','自由']);
    assert.equal(await moveUp(rows.first()).isDisabled(),true);
    assert.equal(await moveDown(rows.last()).isDisabled(),true);
    await moveDown(rows.first()).click();
    assert.deepEqual(await definitions(),['漂う','風','自由']);
    assert.deepEqual(await notes(rows.nth(1)),['語源-0-0','語源-0-1']);
    const movingOrigin=originRows(rows.nth(1)).nth(1);
    await moveUp(movingOrigin).focus();await page.keyboard.press('Enter');
    assert.deepEqual(await notes(rows.nth(1)),['語源-0-1','語源-0-0']);
    assert.deepEqual(await notes(rows.first()),['語源-1-0','語源-1-1']);
    assert.deepEqual(await notes(rows.last()),['語源-2-0','語源-2-1']);
    await page.waitForFunction(()=>document.querySelectorAll('.word-meaning')[1]?.querySelector('.word-origin')?.contains(document.activeElement));
    const expectedMeanings=[meanings[1],{...meanings[0],etymologies:[meanings[0].etymologies[1],meanings[0].etymologies[0]]},meanings[2]];
    assert.deepEqual((await node(word)).draft,initialWord.draft,'unsaved edit is not persisted');
    assert.deepEqual(comparableMeanings((await publicDetails(word)).meanings),meanings);
    await save(page);
    assert.deepEqual(parse((await node(word)).draft.details.meanings),expectedMeanings);
    assert.deepEqual(comparableMeanings((await publicDetails(word)).meanings),meanings,'draft move does not publish');
    await page.reload();await rows.first().waitFor();
    assert.deepEqual(await definitions(),['漂う','風','自由']);
    assert.deepEqual(await notes(rows.nth(1)),['語源-0-1','語源-0-0']);
    await publish(word);
    assert.deepEqual(comparableMeanings((await publicDetails(word)).meanings),expectedMeanings);
    await readerPage.goto(publicRoot+'/words/'+word);
    const publicMeanings=readerPage.locator('.meaning-list > li');
    await publicMeanings.first().waitFor();
    assert.deepEqual(await publicMeanings.locator('.meaning-definition').allTextContents(),['漂う','風','自由']);
    assert.deepEqual(await publicMeanings.nth(1).locator('.meaning-origins a').allTextContents(),['b','a']);
    // Same affordance in the nested rows and no page-wide horizontal overflow.
    const bounds=await page.locator('.adjacent-order-actions button').evaluateAll(els=>els.map(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height})));
    assert.ok(bounds.length>0 && bounds.every(({w,h})=>w>=44&&h>=44),'minimum common action area');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'320px page does not horizontally overflow');
  } finally {
    if(series)try{await author.request.post(base+'/api/admin/nodes/'+series+'/visibility',{headers:{Origin:base},data:{expectedRevision:(await node(series)).revision,isPublic:false,publicSince:null}});}catch(error){console.error('fixture cleanup',error);}
    await reader.close();await author.close();await browser.close();
  }
});
