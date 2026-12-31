/**
 * AC-55 / PB-06: the anonymous home recent list must actually open the
 * published reader for each route class, not merely render a matching label.
 * Real Nuxt, Nest, PostgreSQL and Chromium; synthetic author seeding only.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
assert.notEqual(process.env.NODE_ENV, 'production');
const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);

async function author(method, path, data) {
  const response = await fetch(base + path, {
    method,
    headers: {
      Origin: base,
      'Content-Type': 'application/json',
      Cookie: 'eternalia_author=' + fixture.authorToken,
    },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
  const body = await response.text();
  assert.ok(response.ok, method + ' ' + path + ': ' + response.status + ' ' + body);
  return JSON.parse(body);
}
async function create(kind, parentId, title, details = {}) {
  return (await author('POST', '/api/admin/nodes', {
    kind, parentId, content: { title, ...(kind==='word'||kind==='category'?{}:{body:'published:' + title}), details },
  })).id;
}
async function revision(id) {
  const node = (await author('GET', '/api/admin/nodes')).find(entry => entry.id === id);
  assert.ok(node, 'author node missing: ' + id);
  return node.revision;
}
async function publish(id) {
  await author('POST', '/api/admin/nodes/' + id + '/publish', {
    expectedRevision: await revision(id),
  });
}

test('AC-55: home recent links navigate for all six published item types',
  { timeout: 120_000 }, async () => {
    const prefix = fixture.prefix + '-recent-click-' + randomUUID().slice(0, 8);
    const browser = await chromium.launch({ headless: true });
    let seriesId;
    try {
      seriesId = await create('series', null, prefix + '-series');
      const volumeId = await create('volume', seriesId, prefix + '-volume');
      const partId = await create('part', volumeId, prefix + '-part');
      const chapterTitle = prefix + '-chapter';
      const chapterId = await create('chapter', partId, chapterTitle);
      const categoryId = await create('category', seriesId, prefix + '-category');
      const tipTitle = prefix + '-tip';
      const tipId = await create('tip', categoryId, tipTitle);
      const tipSectionTitle = prefix + '-tip-section';
      const tipSectionId = await create('tipSection', tipId, tipSectionTitle);
      const pos = crypto.randomUUID();
      const languageId = await create('language', seriesId, prefix + '-language', {
        wordClasses: JSON.stringify([{id:pos,name:'名詞',description:''}]),
      });
      const wordTitle = prefix + '-word';
      const wordId = await create('word', languageId, wordTitle, {
        meanings: JSON.stringify([{id:crypto.randomUUID(),partOfSpeechId:pos,definition:'published:' + wordTitle,etymologies:[]}]),
      });
      const grammarTitle = prefix + '-grammar';
      const grammarId = await create('grammar', languageId, grammarTitle);
      const periodId = await create('periodization', seriesId, prefix + '-period');
      const eventTitle = prefix + '-event';
      const eventId = await create('event', periodId, eventTitle);
      for (const id of [seriesId, volumeId, partId, chapterId, categoryId, tipId,
        tipSectionId, languageId, wordId, grammarId, periodId, eventId]) {
        await publish(id);
      }

      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      try {
        const page = await context.newPage();
        const destinations = [
          { id: chapterId, title: chapterTitle, path: '/series/' + seriesId + '/stories/' + volumeId + '/parts/' + partId + '/chapters/' + chapterId },
          { id: tipId, title: tipTitle, path: '/series/' + seriesId + '/settings/' + categoryId + '/' + tipId },
          { id: tipSectionId, title: tipSectionTitle, path: '/series/' + seriesId + '/settings/' + categoryId + '/' + tipId + '/sections/' + tipSectionId },
          { id: wordId, title: wordTitle, path: '/series/' + seriesId + '/dictionaries/' + languageId + '/words/' + wordId },
          { id: grammarId, title: grammarTitle, path: '/series/' + seriesId + '/dictionaries/' + languageId + '/grammar/' + grammarId },
          { id: eventId, title: eventTitle, path: '/series/' + seriesId + '/timeline/periods/' + periodId + '/events/' + eventId },
        ];
        for (const { id, title, path } of destinations) {
          await page.goto(base + '/');
          const recentList = page.locator('main ol.reader-list');
          const link = recentList.getByRole('link', { name: title, exact: true });
          await link.waitFor();
          assert.equal(await link.getAttribute('href'), '/jump/' + id,
            'new-post jump must target the published reader by stable ID');
          await link.click();
          if(id===eventId){
            const modal=page.getByRole('dialog',{name:title,exact:true});
            await modal.getByText('published:'+title,{exact:true}).waitFor();
            assert.equal(page.url(),base+'/');
            await page.keyboard.press('Escape');
            await modal.waitFor({state:'hidden'});
            await page.locator('.aside-toggle').click();
            const aside=page.locator('#updates-aside .recent-aside-item[href="/jump/'+id+'"]');
            await aside.click();
            await modal.getByText('published:'+title,{exact:true}).waitFor();
            await page.keyboard.press('Escape');
            await modal.waitFor({state:'hidden'});
            await page.waitForFunction(()=>document.activeElement?.matches('#updates-aside .recent-aside-item'));
            assert.ok(await aside.evaluate(link=>link===document.activeElement));
            assert.equal(await page.locator('.aside-toggle').getAttribute('aria-expanded'),'true');
            await page.goto(base+'/jump/'+id);
          }
          await page.waitForURL(url => url.pathname === path);
          const detail=id===eventId?page.locator('main dialog:modal'):page.locator('main article');
          await detail.getByRole('heading', { name: title, exact: true }).waitFor();
          await detail.getByText('published:' + title, { exact: true }).waitFor();
          if(id===eventId){
            assert.equal(await detail.locator('time').count(),2);
            assert.equal(await page.locator('.timeline-unplaced a[href="'+path+'"]').count(),1);
          }
          assert.equal(await page.locator('main [role="alert"]').count(), 0);
        }
        await page.close();
      } finally {
        await context.close();
      }
    } finally {
      if (seriesId) {
        try {
          await author('POST', '/api/admin/nodes/' + seriesId + '/visibility', {
            expectedRevision: await revision(seriesId), isPublic: false, publicSince: null,
          });
        } catch { /* preserve the primary assertion failure */ }
      }
      await browser.close();
    }
  });

// A-X02: request pending/failure/normal-empty are distinct even on a mobile drawer.
// Deliberately controlled HTTP responses test the UI boundary, not a backend outage.
test('A-X02: recent sidebar masks stale links during revalidation and supports retry in ja/en',
  { timeout: 120_000 }, async () => {
    const prefix = fixture.prefix + '-aside-status-' + randomUUID().slice(0, 8);
    const browser = await chromium.launch({headless:true});
    let seriesId;
    try {
      seriesId = await create('series', null, prefix + '-world');
      const category = await create('category', seriesId, prefix + '-category');
      const title = prefix + '-tip';
      const tip = await create('tip', category, title);
      for (const id of [seriesId,category,tip]) await publish(id);
      const publicSince = Date.UTC(2000,0,1);
      await author('POST','/api/admin/nodes/'+tip+'/visibility',{
        expectedRevision:await revision(tip),isPublic:true,publicSince,
      });
      const publishedAt = (await author('GET','/api/admin/nodes')).find(n=>n.id===tip).published.publishedAt;
      for (const id of [seriesId,tip]) await author('PATCH','/api/admin/nodes/'+id,{
        expectedRevision:await revision(id),content:{title:prefix+'-PRIVATE-DRAFT-'+id,body:'PRIVATE-DRAFT',details:{}},
      });
      for (const variant of [
        {locale:'ja',width:1280,loading:'更新情報を読み込んでいます。',error:'更新情報を取得できませんでした。',empty:'新着・更新情報はありません。',retry:'再試行'},
        {locale:'en',width:390,loading:'Loading recent updates…',error:'Unable to load recent updates.',empty:'No recent updates.',retry:'Retry'},
      ]) {
        const context = await browser.newContext({viewport:{width:variant.width,height:900}});
        try {
          await context.addCookies([{name:'eternalia-ui-language',value:variant.locale,url:base}]);
          const page = await context.newPage();
          await page.goto(base+'/search');
          await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
          if (variant.width < 1100) await page.locator('button.aside-toggle:not(:disabled)').click();
          const aside = page.locator('#updates-aside');
          const link = aside.getByRole('link',{name:title,exact:true});
          await link.waitFor();
          assert.equal(await link.getAttribute('href'), '/jump/'+tip);
          const row = link.locator('xpath=ancestor::li[1]');
          assert.equal(await row.locator('a').count(),1,'one interaction surface per sidebar item');
          assert.equal(await link.locator('.recent-series-name').innerText(),prefix+'-world');
          assert.equal(await link.locator('.recent-kind').innerText(),variant.locale==='ja'?'設定':'Setting');
          const format = new Intl.DateTimeFormat(variant.locale==='ja'?'ja-JP':'en-US',{
            timeZone:'Asia/Tokyo',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,
          });
          for (const [selector,epoch] of [['.recent-public-start time',publicSince],['.recent-public-update time',publishedAt]]) {
            const time = link.locator(selector);
            assert.equal(await time.getAttribute('datetime'),new Date(epoch).toISOString());
            assert.equal(await time.innerText(),format.format(new Date(epoch)));
          }
          const response = await page.request.get(base+'/api/public/recent');
          assert.equal(response.status(),200);
          const item=(await response.json()).find(n=>n.id===tip);
          assert.deepEqual([item.seriesId,item.seriesTitle,item.kind,item.publicSince,item.publishedAt],
            [seriesId,prefix+'-world','tip',publicSince,publishedAt]);
          assert.ok(!JSON.stringify(item).includes('PRIVATE-DRAFT'));
          let release;
          const held = new Promise(resolve => { release = resolve; });
          try {
            await page.route('**/api/public/recent', async route => {
              await held;
              await route.fulfill({status:503,contentType:'application/json',body:'{"message":"offline"}'});
            });
            const request = page.waitForRequest(r => r.url().endsWith('/api/public/recent'));
            const failed = page.waitForResponse(r => r.url().endsWith('/api/public/recent') && r.status()===503);
            await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
            await request;
            await aside.getByRole('status').getByText(variant.loading,{exact:true}).waitFor();
            assert.equal(await link.isVisible(),false,'stale link must not survive pending');
            assert.equal(await aside.getByText(variant.empty,{exact:true}).isVisible(),false);
            release();
            await failed;
            await aside.getByRole('alert').getByText(variant.error,{exact:true}).waitFor();
            assert.equal(await link.isVisible(),false,'stale link must not survive failure');
            assert.equal(await aside.getByText(variant.empty,{exact:true}).isVisible(),false);
          } finally { release?.(); }
          await page.unroute('**/api/public/recent');
          const restored = page.waitForResponse(r => r.url().endsWith('/api/public/recent') && r.status()===200);
          await aside.getByRole('button',{name:variant.retry,exact:true}).click();
          await restored;
          await link.waitFor();
          assert.equal(await aside.getByRole('alert').count(),0);
          await page.route('**/api/public/recent', route => route.fulfill({status:200,contentType:'application/json',body:'[]'}));
          const empty = page.waitForResponse(r => r.url().endsWith('/api/public/recent') && r.status()===200);
          await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
          await empty;
          await aside.getByText(variant.empty,{exact:true}).waitFor();
          assert.equal(await aside.getByRole('alert').count(),0);
          assert.equal(await link.isVisible(),false);
          await page.unroute('**/api/public/recent');
          // Shell focus cycle for the reachable empty and single-item sidebar
          // states. Reuse this controlled HTTP response fixture; do not alter
          // product DOM or seed/delete unrelated records to force cardinality.
          if (variant.width < 1100) {
            const opener=page.locator('button.aside-toggle');
            const otherOpener=page.locator('button.nav-toggle');
            const focused=async target=>assert.equal(await target.evaluate(el=>el===document.activeElement),true);
            const reopen=async first=>{
              await page.keyboard.press('Escape');
              await opener.focus();
              assert.equal(await opener.getAttribute('aria-expanded'),'false');
              await opener.press('Space');
              await page.waitForFunction(()=>document.querySelector('.aside-toggle')?.getAttribute('aria-expanded')==='true');
              await focused(first);
              assert.equal(await page.locator('main').evaluate(el=>el.inert),true);
            };
            assert.equal(await aside.locator('a[href],button:not([disabled])').count(),0);
            await reopen(aside);
            for (const key of ['Tab','Shift+Tab']) {
              await page.keyboard.press(key);
              await focused(opener);
              await otherOpener.focus();
              await focused(otherOpener);
              await page.keyboard.press(key);
              await focused(opener);
            }
            await page.route('**/api/public/recent',route=>route.fulfill({
              status:200,contentType:'application/json',body:JSON.stringify([item]),
            }));
            const single=page.waitForResponse(r=>r.url().endsWith('/api/public/recent')&&r.status()===200);
            await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
            await single;
            await link.waitFor();
            assert.equal(await aside.locator('a[href],button:not([disabled])').count(),1);
            await reopen(link);
            for (const key of ['Tab','Shift+Tab']) {
              await page.keyboard.press(key);
              await focused(opener);
              await page.keyboard.press(key);
              await focused(link);
            }
            await otherOpener.focus();
            await focused(otherOpener);
            await page.keyboard.press('Tab');
            await focused(opener);
            await otherOpener.focus();
            await page.keyboard.press('Shift+Tab');
            await focused(link);
            await page.keyboard.press('Escape');
            await page.waitForFunction(()=>document.activeElement===document.querySelector('.aside-toggle'));
            assert.equal(await page.locator('main').evaluate(el=>el.inert),false);
            await page.unroute('**/api/public/recent');
          }
        } finally { await context.close(); }
      }
    } finally {
      if (seriesId) {
        try { await author('POST','/api/admin/nodes/'+seriesId+'/visibility',{expectedRevision:await revision(seriesId),isPublic:false,publicSince:null}); }
        catch { /* preserve primary test failure */ }
      }
      await browser.close();
    }
  });
