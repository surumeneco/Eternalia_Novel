/** TL-03/04: common-year comparison and public-only projection through real
 * Nuxt, HTTP and disposable PostgreSQL. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('AC-42/68: anonymous period comparison aligns common years, supports selection, and excludes hidden data',
  { timeout: 90_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback app required');
    const browser = await chromium.launch({ headless: true });
    try {
      const author = await browser.newContext();
      const reader = await browser.newContext({ viewport: { width: 390, height: 844 } });
      try {
        await author.addCookies([{
          name: 'eternalia_author', value: fixture.authorToken, url: base,
          httpOnly: true, sameSite: 'Lax',
        }]);
        const prefix = fixture.prefix + '-period-filter';
        async function create(kind, parentId, title, details = {}) {
          const response = await author.request.post(base + '/api/admin/nodes', {
            headers: { Origin: base },
            data: { kind, parentId, content: { title, body: '', details } },
          });
          assert.equal(response.status(), 201, await response.text());
          return (await response.json()).id;
        }
        async function publish(id) {
          const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
            headers: { Origin: base }, data: { expectedRevision: 1 },
          });
          assert.equal(response.status(), 200, await response.text());
        }
        const secondPeriodTitle = prefix + '-second-period';
        const earlierTitle = prefix + '-early-event';
        const laterTitle = prefix + '-late-event';
        const secondPeriod = await create('periodization', fixture.seriesA, secondPeriodTitle, { relativeYears: '100' });
        const later = await create('event', secondPeriod, laterTitle, { year: '18' });
        const earlier = await create('event', secondPeriod, earlierTitle, { year: '-4' });
        const referencePeriod = await create('periodization', fixture.seriesA, prefix + '-reference-period', { relativeYears: '0' });
        const first = await create('event', referencePeriod, prefix + '-first-event', { year: '20' });
        const sameTime = await create('event', referencePeriod, prefix + '-same-time', { year: '96' });
        for (const id of [secondPeriod, later, earlier, referencePeriod, first, sameTime]) await publish(id);

        const page = await reader.newPage();
        const response = await page.goto(base + '/timeline/' + fixture.seriesA);
        assert.equal(response?.status(), 200);
        const filter = page.locator('.period-filter');
        const choice = id => filter.locator('input[type="checkbox"][value="'+id+'"]');
        const clear = filter.getByRole('button',{name:'選択を解除'});
        const all = filter.getByRole('button',{name:'すべての年代区分'});
        const table = page.locator('.timeline-comparison');
        await choice(secondPeriod).waitFor();
        assert.equal(await choice(fixture.period).count(),1,'existing public period remains selectable');
        assert.equal(await choice(secondPeriod).isChecked(),true);
        assert.equal(await choice(referencePeriod).isChecked(),true);
        assert.equal(await page.locator('main').getByText(fixture.prefix + '-visible-event', { exact: true }).count(), 1,
          'existing uncalibrated published events remain visible in fallback');
        await clear.click();
        await page.getByText('比較する年代区分を選択してください。',{exact:true}).waitFor();
        assert.equal(await table.count(),0,'zero selection differs from all');
        await choice(secondPeriod).check();
        assert.deepEqual(await table.locator('thead th a').allTextContents(),[secondPeriodTitle]);
        assert.deepEqual(await table.locator('tbody td a').allTextContents(),[earlierTitle,laterTitle]);
        assert.deepEqual(await table.locator('tbody th[scope="row"]').allTextContents(),['96','118']);
        assert.equal(await page.locator('main').getByText(fixture.prefix + '-visible-event', { exact: true }).count(), 0);
        await choice(referencePeriod).check();
        const chronologicalTitles = await table.locator('tbody td a').allTextContents();
        const expectedTitles = [prefix + '-first-event', earlierTitle, prefix + '-same-time', laterTitle];
        assert.deepEqual(chronologicalTitles, expectedTitles,'C=R+E and stable period order');
        const common = table.locator('tbody tr').filter({has:page.getByRole('rowheader',{name:'96',exact:true})});
        assert.equal(await common.count(),1,'same common year is one row');
        assert.deepEqual(await common.locator('td .event-year').allTextContents(),['-4','96']);
        assert.deepEqual(await common.locator('td a').allTextContents(),[earlierTitle,prefix+'-same-time']);
        const firstRow=table.locator('tbody tr').filter({has:page.getByRole('rowheader',{name:'20',exact:true})});
        assert.deepEqual(await firstRow.locator('td .event-year').allTextContents(),['-80','20']);
        assert.equal(await firstRow.locator('td').first().locator('a').count(),0,'empty cell still shows converted year, no dummy link');
        for(const width of [320,390,768,1280]){
          await page.setViewportSize({width,height:844});
          const dimensions=await page.locator('.timeline-scroll').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth,page:document.documentElement.scrollWidth,viewport:innerWidth}));
          assert.ok(dimensions.page<=dimensions.viewport+1,'page width must stay within viewport '+width);
          if(width===320)assert.ok(dimensions.scroll>dimensions.client,'narrow view uses table-local horizontal scroll');
        }
        await page.setViewportSize({width:390,height:844});
        await all.click();
        assert.equal(await choice(fixture.period).isChecked(),true);
        // An unpublished period draft edit must not affect the anonymous chronology.
        const revise = await author.request.patch(base + '/api/admin/nodes/' + referencePeriod, {
          headers: { Origin: base }, data: {
            expectedRevision: 1,
            content: { title: prefix + '-reference-period', body: '', details: { relativeYears: '-1000' } },
          },
        });
        assert.equal(revise.status(), 200, await revise.text());
        await page.reload();
        const stillPublished = table.locator('tbody tr').filter({has:page.getByRole('link',{name:prefix+'-first-event',exact:true})});
        assert.equal(await stillPublished.getByRole('rowheader').innerText(),'20','only published R=0 may drive public chronology');

        const hide = await author.request.post(base + '/api/admin/nodes/' + secondPeriod + '/visibility', {
          headers: { Origin: base },
          data: { expectedRevision: 1, isPublic: false, publicSince: null },
        });
        assert.equal(hide.status(), 200, await hide.text());
        await page.reload();
        assert.equal(await choice(secondPeriod).count(), 0,
          'hidden parent must no longer be a filter option');
        assert.equal(await page.locator('main').getByText(earlierTitle, { exact: true }).count(), 0);
        assert.equal(await page.locator('main').getByText(laterTitle, { exact: true }).count(), 0);
        assert.equal((await reader.request.get(base + '/api/public/items/' + earlier)).status(), 404,
          'hidden parent must also block direct child API reads');
        assert.equal((await reader.request.get(base + '/api/public/items/' + fixture.event)).status(), 200,
          'hiding one period must not alter an unrelated published period');
      } finally {
        await reader.close();
        await author.close();
      }
    } finally {
      await browser.close();
    }
  });
