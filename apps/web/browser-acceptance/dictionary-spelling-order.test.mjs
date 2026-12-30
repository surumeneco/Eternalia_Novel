/**
 * LG-07 / DICT-01: real reader dictionary word order after public publication.
 * Runs on disposable PostgreSQL, Nest/Nuxt and a synthetic author session.
 * This tests rendered word order, not a hypothetical sorting selector.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('LG-07: each public language displays spelling ascending, independent of creation order and POS filter', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback HTTP required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{ name: 'eternalia_author', value: fixture.authorToken,
      url: base, httpOnly: true, sameSite: 'Lax' }]);
    const reader = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' });
    const prefix = fixture.prefix + '-spelling-order';
    async function nodes() {
      const response = await author.request.get(base + '/api/admin/nodes');
      assert.equal(response.status(), 200, await response.text());
      return response.json();
    }
    async function create(kind, parentId, title, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const entry = (await nodes()).find(node => node.id === id);
      assert.ok(entry);
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: entry.revision },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const classMap = new Map(['名詞', '動詞'].map(name => [name, randomUUID()]));
    const senses = (partOfSpeech, definition) => ({
      meanings: JSON.stringify([{ id: randomUUID(), partOfSpeechId: classMap.get(partOfSpeech), definition, etymologies: [] }]),
    });
    const series = await create('series', null, prefix + '-series');
    const languageAName = prefix + '-language-A';
    const languageBName = prefix + '-language-B';
    const classes = {wordClasses: JSON.stringify(['名詞', '動詞'].map(name => ({id: classMap.get(name), name, description: ''})))};
    const languageA = await create('language', series, languageAName, classes);
    const languageB = await create('language', series, languageBName, classes);
    const zeta = prefix + '-zeta';
    const alpha = prefix + '-alpha';
    const beta = prefix + '-beta';
    const omega = prefix + '-omega';
    const delta = prefix + '-delta';
    const wordIds = [
      await create('word', languageA, zeta, senses('名詞', '海')),
      await create('word', languageA, beta, senses('動詞', '歩く')),
      await create('word', languageA, alpha, senses('名詞', '空')),
      await create('word', languageB, omega, senses('動詞', '歩く')),
      await create('word', languageB, delta, senses('名詞', '空')),
    ];
    // Languages without a character master retain the Japanese collation fallback.
    // These two distinct spellings reverse order between ja and en-US.
    const languageCName = prefix + '-language-C';
    const languageC = await create('language', series, languageCName, classes);
    const hiragana = prefix + '-あ';
    const smallKatakana = prefix + '-ァ';
    wordIds.push(await create('word', languageC, hiragana, senses('名詞', '空')));
    wordIds.push(await create('word', languageC, smallKatakana, senses('名詞', '海')));
    // This language deliberately reverses the lexical order of its glyphs and
    // contains a multicodepoint glyph. Each word has the same POS so neither
    // POS nor creation order can accidentally determine the result.
    const languageDName = prefix + '-language-D';
    const characters = ['z','ch','a','c'].map(glyph => ({id:randomUUID(),glyph,pronunciation:'',canStart:true,canEnd:true,nextIds:[]}));
    const languageD = await create('language',series,languageDName,{...classes,characters:JSON.stringify(characters)});
    for(const spelling of ['q','c','a','za','zz','ch','z'])
      wordIds.push(await create('word',languageD,spelling,senses('名詞','意味')));
    await publish(series); await publish(languageA); await publish(languageB); await publish(languageC); await publish(languageD);
    for (const id of wordIds) await publish(id);
    const page = await reader.newPage();
    const openLanguage = async (languageId, languageName) => {
      await page.goto(base + '/series/' + series + '/dictionaries/' + languageId);
      await page.getByRole('heading', { name: languageName, exact: true }).waitFor();
    };
    const words = async () => page.locator('.domain-list > li > a .card-link-title').allTextContents();
    await openLanguage(languageA, languageAName);
    assert.deepEqual(await words(), [alpha, beta, zeta]);
    await page.getByLabel('品詞').selectOption('名詞');
    assert.deepEqual(await words(), [alpha, zeta]);
    await page.getByLabel('品詞').selectOption('');
    assert.deepEqual(await words(), [alpha, beta, zeta]);
    // LG-07: POS master order and spelling order are distinct. Verify the
    // actual published master changes, not just an unchanged list after save.
    const beforePos=(await nodes()).find(n=>n.id===languageA);
    assert.ok(beforePos);
    const originalPos=JSON.parse(beforePos.draft.details.wordClasses);
    const reversedPos=[...originalPos].reverse();
    assert.notDeepEqual(reversedPos,originalPos);
    const beforeWords=(await nodes()).filter(n=>wordIds.slice(0,3).includes(n.id));
    const readPublishedPos=async()=>{
      const response=await reader.request.get(base+'/api/public/items/'+languageA);
      assert.equal(response.status(),200,await response.text());
      return JSON.parse((await response.json()).content.details.wordClasses);
    };
    assert.deepEqual(await readPublishedPos(),originalPos);
    const posChange=await author.request.patch(base+'/api/admin/nodes/'+languageA,{
      headers:{Origin:base},data:{expectedRevision:beforePos.revision,content:{
        ...beforePos.draft,details:{...beforePos.draft.details,wordClasses:JSON.stringify(reversedPos)},
      }},
    });
    assert.equal(posChange.status(),200,await posChange.text());
    assert.deepEqual(JSON.parse((await nodes()).find(n=>n.id===languageA).draft.details.wordClasses),reversedPos);
    assert.deepEqual(await readPublishedPos(),originalPos,'draft POS reordering cannot leak');
    await openLanguage(languageA,languageAName);
    assert.deepEqual(await words(),[alpha,beta,zeta]);
    await publish(languageA);
    assert.deepEqual(await readPublishedPos(),reversedPos,'real published master must have the reversed order');
    await openLanguage(languageA,languageAName);
    assert.deepEqual(await words(),[alpha,beta,zeta],'changing only POS master order cannot reorder words');
    await page.getByLabel('品詞').selectOption('名詞');
    assert.deepEqual(await words(),[alpha,zeta]);
    await page.getByLabel('品詞').selectOption('動詞');
    assert.deepEqual(await words(),[beta]);
    assert.deepEqual((await nodes()).filter(n=>wordIds.slice(0,3).includes(n.id)),beforeWords,
      'reordering the POS master cannot change word records or their snapshots');
    await openLanguage(languageB, languageBName);
    assert.deepEqual(await words(), [delta, omega]);
    await page.getByLabel('品詞').selectOption('名詞');
    assert.deepEqual(await words(), [delta]);
    assert.equal(await page.getByRole('heading', { name: languageAName, exact: true }).count(), 0);
    await openLanguage(languageC, languageCName);
    assert.deepEqual(await words(), [smallKatakana, hiragana], 'canonical dictionary route must retain adopted Japanese spelling comparator');
    await openLanguage(languageD, languageDName);
    const oldOrder=['z','zz','za','ch','a','c','q'];
    assert.deepEqual(await words(),oldOrder,'public list follows the published character master');
    await page.getByLabel('品詞').selectOption('名詞');
    assert.deepEqual(await words(),oldOrder,'filter retains the language-specific sort order');
    // Reorder the language draft without publishing it. Author list uses the
    // draft alphabet while the public reader must still use the old snapshot.
    const current=(await nodes()).find(n=>n.id===languageD);
    const revised=[characters[2],characters[3],characters[1],characters[0]];
    const change=await author.request.patch(base+'/api/admin/nodes/'+languageD,{
      headers:{Origin:base},data:{expectedRevision:current.revision,content:{...current.draft,details:{...current.draft.details,characters:JSON.stringify(revised)}}},
    });
    assert.equal(change.status(),200,await change.text());
    const newOrder=['a','c','ch','z','za','zz','q'];
    await openLanguage(languageD,languageDName);
    assert.deepEqual(await words(),oldOrder,'draft character order cannot leak');
    const authorPage=await author.newPage();
    const refreshed=authorPage.waitForResponse(r=>r.url()===base+'/api/admin/grid/word?seriesId='+series);
    await authorPage.goto(base+'/admin/series/'+series+'/dictionaries/words');
    const grid=await refreshed;
    assert.equal(grid.status(),200);
    await grid.finished();
    await authorPage.locator('[data-parent-filter="language"]').selectOption(languageD);
    const authorRows=authorPage.locator('.admin-node-grid tbody th[scope="row"]');
    await authorRows.first().waitFor();
    await authorPage.waitForFunction(n=>document.querySelectorAll('.admin-node-grid tbody th[scope="row"]').length===n,newOrder.length);
    assert.deepEqual(await authorRows.allTextContents(),newOrder,'author list uses the selected language draft order');
    assert.equal(await authorPage.getByRole('columnheader',{name:'表示順',exact:true}).count(),0);
    await publish(languageD);
    await openLanguage(languageD,languageDName);
    assert.deepEqual(await words(),newOrder,'language publication updates word sorting without republishing words');
    await authorPage.close();
    await page.close();
    await reader.close();
    await author.close();
  } finally { await browser.close(); }
});
