/**
 * AC-67 / LG-07 / PB-03 exploratory real-browser acceptance.
 * Verifies existing compound filters and public projection, not proposed sorting.
 * Disposable PostgreSQL and synthetic author session; no real Discord login.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('AC-67: language, part of speech and meaning filters combine without leaking hidden words', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback HTTP required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const reader = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const prefix = fixture.prefix + '-dictionary-combinations';
    async function nodes() {
      const r = await author.request.get(base + '/api/admin/nodes');
      assert.equal(r.status(), 200, await r.text());
      return r.json();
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
      const item = (await nodes()).find(n => n.id === id);
      assert.ok(item, 'missing publish input: ' + id);
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: item.revision },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    async function hide(id) {
      const item = (await nodes()).find(n => n.id === id);
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/visibility', {
        headers: { Origin: base },
        data: { expectedRevision: item.revision, isPublic: false, publicSince: null },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const classMap = new Map(['名詞', '動詞'].map(name => [name, randomUUID()]));
    const senses = entries => JSON.stringify(entries.map(([partOfSpeech, definition]) => ({
      id: randomUUID(), partOfSpeechId: classMap.get(partOfSpeech), definition, etymologies: [],
    })));
    const series = await create('series', null, prefix + '-world');
    const classes = {wordClasses: JSON.stringify(['名詞', '動詞'].map(name => ({id: classMap.get(name), name, description: ''})))};
    const languageA = await create('language', series, prefix + '-A', classes);
    const languageB = await create('language', series, prefix + '-B', classes);
    const wordAName = prefix + '-one';
    const wordBName = prefix + '-two';
    const wordCName = prefix + '-three';
    const wordA = await create('word', languageA, wordAName, {
      meanings: senses([['名詞', '海の意味'], ['動詞', '走る意味']]),
    });
    const wordB = await create('word', languageA, wordBName, {
      meanings: senses([['動詞', '火の意味']]),
    });
    const wordC = await create('word', languageB, wordCName, {
      meanings: senses([['名詞', '海の意味']]),
    });
    const hiddenName = prefix + '-secret';
    const hidden = await create('word', languageA, hiddenName, {
      meanings: senses([['名詞', '海の秘密']]),
    });
    const unpublishedName = prefix + '-unpublished';
    const unpublished = await create('word', languageA, unpublishedName, {
      meanings: senses([['名詞', '海の未公開']]),
    });
    const otherSeries = await create('series', null, prefix + '-other-world');
    const foreignLanguage = await create('language', otherSeries, prefix + '-other-language', classes);
    const foreignName = prefix + '-foreign';
    const foreign = await create('word', foreignLanguage, foreignName, {
      meanings: senses([['名詞', '海の意味']]),
    });
    for (const id of [series, languageA, languageB, wordA, wordB, wordC, hidden,
      otherSeries, foreignLanguage, foreign]) await publish(id);
    await hide(hidden);

    const treeResponse = await reader.request.get(base + '/api/public/series/' + series + '/tree');
    assert.equal(treeResponse.status(), 200);
    const publicIds = new Set((await treeResponse.json()).map(item => item.id));
    for (const id of [wordA, wordB, wordC]) assert.ok(publicIds.has(id), 'missing public word ' + id);
    for (const id of [hidden, unpublished, foreign]) {
      assert.equal(publicIds.has(id), false, 'leaked hidden, unpublished or other-series word: ' + id);
    }

    const page = await reader.newPage();
    const wordLink = name => page.locator('.domain-list').getByRole('link', { name, exact: true });
    await page.goto(base + '/series/' + series + '/dictionaries/' + languageA);
    const query = page.getByLabel('単語を検索');
    const part = page.getByLabel('品詞');
    await query.fill('海の意味');
    await wordLink(wordAName).waitFor();
    assert.equal(await wordLink(wordBName).count(), 0, 'nonmatching sense is excluded');
    assert.equal(await wordLink(wordCName).count(), 0, 'another language is not in this language home');
    await part.selectOption('名詞');
    assert.equal(await wordLink(wordAName).count(), 1);
    const aUrl=new URL(await wordLink(wordAName).getAttribute('href'),base);
    assert.equal(aUrl.pathname,'/series/'+series+'/dictionaries/'+languageA+'/words/'+wordA);
    assert.equal(aUrl.searchParams.get('q'),'海の意味');
    assert.equal(aUrl.searchParams.get('pos'),'名詞');
    await part.selectOption('動詞');
    assert.equal(await wordLink(wordAName).count(), 0,
      'the queried sense must have the selected part of speech');
    await query.fill(wordAName);
    await wordLink(wordAName).waitFor();
    assert.equal(await wordLink(wordAName).count(), 1, 'spelling match with a verb sense remains');
    await query.fill('火の意味');
    await wordLink(wordBName).waitFor();
    assert.equal(await wordLink(wordAName).count(), 0);
    await part.selectOption('名詞');
    assert.equal(await wordLink(wordBName).count(), 0);
    await page.goto(base + '/series/' + series + '/dictionaries/' + languageB);
    await page.getByLabel('単語を検索').fill('海の意味');
    await wordLink(wordCName).waitFor();
    assert.equal(await wordLink(wordAName).count(), 0);
    const cUrl=new URL(await wordLink(wordCName).getAttribute('href'),base);
    assert.equal(cUrl.pathname,'/series/'+series+'/dictionaries/'+languageB+'/words/'+wordC);
    assert.equal(cUrl.searchParams.get('q'),'海の意味');
    assert.equal(cUrl.searchParams.get('pos'),null);
    const visible = await page.locator('main').innerText();
    for (const secret of [hiddenName, unpublishedName, foreignName, '海の秘密', '海の未公開']) {
      assert.ok(!visible.includes(secret), 'private, draft-only or other-series information leaked: ' + secret);
    }
    await page.close();
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});
