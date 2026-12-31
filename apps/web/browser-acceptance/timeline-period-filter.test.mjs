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
        const response = await page.goto(base + '/series/' + fixture.seriesA + '/timeline');
        assert.equal(response?.status(), 200);
        const filter = page.locator('.period-filter');
        const choice = id => filter.locator('input[type="checkbox"][value="'+id+'"]');
        const all = filter.getByRole('checkbox',{name:'すべての年代区分'});
        const baseTitle = (await (await reader.request.get(base+'/api/public/items/'+fixture.period)).json()).content.title;
        const table = page.locator('.timeline-comparison');
        await choice(secondPeriod).waitFor();
        assert.equal(await choice(fixture.period).count(),1,'existing public period remains selectable');
        assert.equal(await choice(secondPeriod).isChecked(),true);
        assert.equal(await choice(referencePeriod).isChecked(),true);
        assert.equal(await page.locator('main').getByText(fixture.prefix + '-visible-event', { exact: true }).count(), 1,
          'existing base period published events remain visible');
        const initialColumns=await table.locator('thead th a').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
        const initialChoices=await filter.locator('.period-options input').count();
        assert.equal(initialColumns.length,initialChoices);
        assert.equal(new Set(initialColumns).size,initialChoices);
        // A zero-result search is a status, not an expanded empty listbox.
        // Preserve the committed epoch on Enter/Escape and reopen valid options.
        const combo=page.locator('#timeline-base-input');
        assert.equal(await combo.inputValue(),baseTitle);
        await combo.click();
        await combo.fill(prefix+'-no-matching-epoch');
        const noMatch=page.locator('.timeline-base-select [role="status"]');
        await noMatch.waitFor();
        assert.ok((await noMatch.innerText()).trim().length>0);
        assert.equal(await combo.getAttribute('aria-expanded'),'false');
        assert.equal(await combo.getAttribute('aria-activedescendant'),null);
        assert.equal(await page.locator('.timeline-base-select').getByRole('listbox').count(),0);
        await combo.press('Enter');
        await noMatch.waitFor();
        await combo.press('Escape');
        assert.equal(await combo.inputValue(),baseTitle);
        await combo.click();
        await combo.fill(secondPeriodTitle);
        await page.getByRole('option',{name:secondPeriodTitle,exact:true}).waitFor();
        assert.equal(await combo.getAttribute('aria-expanded'),'true');
        assert.equal(await noMatch.isVisible(),false);
        await combo.press('Enter');
        assert.equal(await combo.inputValue(),secondPeriodTitle);
        const years = () => table.locator('tbody th[scope="row"]').allTextContents();
        const committed = await years();
        for (const blank of ['', '　']) {
          await combo.click();
          await combo.fill(baseTitle);
          await combo.fill(blank);
          await combo.press('Enter');
          assert.equal(await combo.inputValue(), secondPeriodTitle);
          assert.deepEqual(await years(), committed);
        }
        await combo.click();
        await combo.fill(baseTitle);
        await page.getByRole('option',{name:baseTitle,exact:true}).waitFor();
        // A conversion keystroke belongs to the IME, including browsers
        // that send keyCode 229 at the end of composition.
        for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
          for (const key of ['ArrowDown', 'ArrowUp', 'Enter', 'Escape']) {
            const unhandled = await combo.evaluate((el, options) =>
              el.dispatchEvent(new KeyboardEvent('keydown', { ...options, bubbles: true, cancelable: true })),
              { ...init, key });
            assert.equal(unhandled, true, key);
          }
          assert.equal(await combo.getAttribute('aria-expanded'), 'true');
          assert.deepEqual(await years(), committed);
        }
        await combo.press('Enter');
        assert.equal(await combo.inputValue(),baseTitle);
        await all.uncheck();
        assert.equal(await choice(secondPeriod).isChecked(),false);
        assert.equal(await choice(referencePeriod).isChecked(),false);
        assert.equal(await table.count(),1,'zero selection displays all public periods');
        assert.equal(await filter.locator('.period-options input:checked').count(),0);
        assert.deepEqual(await table.locator('thead th a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),initialColumns);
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
        assert.equal(await all.isChecked(),false);
        const opener=table.getByRole('link',{name:earlierTitle,exact:true});
        for(const how of ['button','Escape','back']){
          await opener.focus();await opener.press('Enter');
          const dialog=page.locator('.timeline-modal[open]');
          await dialog.getByRole('heading',{name:earlierTitle,exact:true}).waitFor();
          assert.deepEqual(await dialog.locator('article > p').allTextContents(),
            [secondPeriodTitle+' - -4',baseTitle+' - 96'],'the event keeps its local year and the current comparison year');
          if(how==='button')await dialog.getByRole('button',{name:'閉じる'}).click();
          else if(how==='Escape')await page.keyboard.press('Escape');
          else await page.goBack();
          await dialog.waitFor({state:'hidden'});
          await page.waitForFunction(()=>document.activeElement?.matches('.timeline-comparison td a'));
          assert.ok(await opener.evaluate(el=>el===document.activeElement));
          assert.equal(await combo.inputValue(),baseTitle);
          assert.equal(await filter.locator('.period-options input:checked').count(),2);
          assert.equal(await all.isChecked(),false);
        }
        // R20/R21: published detail pages expose semantic year labels and
        // preserve the local/common-year distinction, including missing R.
        const detail=await reader.newPage();
        const periodUrl=base+'/series/'+fixture.seriesA+'/timeline/periods/';
        await detail.goto(periodUrl+secondPeriod);
        await detail.getByRole('heading',{name:secondPeriodTitle,exact:true}).waitFor();
        assert.deepEqual(await detail.locator('.timeline-detail-years dt').allTextContents(),[baseTitle+' - 基準年 (区分内年0)']);
        assert.deepEqual(await detail.locator('.timeline-detail-years dd').allTextContents(),['100']);
        assert.deepEqual(await detail.locator('.timeline-detail-events li a').allTextContents(),[earlierTitle,laterTitle]);
        assert.deepEqual(await detail.locator('.timeline-detail-events .event-year-value').allTextContents(),['-4','96','18','118']);
        const openFrom=async(link,close)=>{
          const before=detail.url();
          const top=await link.evaluate(el=>{el.scrollIntoView({block:'center',behavior:'instant'});return scrollY;});
          await link.click();
          const dialog=detail.locator('.timeline-modal[open]');
          await dialog.getByRole('heading',{name:earlierTitle,exact:true}).waitFor({timeout:5000});
          assert.deepEqual(await dialog.locator('article > p').allTextContents(),[secondPeriodTitle+' - -4',baseTitle+' - 96']);
          assert.equal(detail.url(),before);
          await close();
          await dialog.waitFor({state:'hidden'});
          await detail.waitForFunction(()=>document.activeElement?.tagName==='A');
          assert.ok(await link.evaluate(el=>el===document.activeElement));
          await detail.waitForFunction(y=>Math.abs(scrollY-y)<=1,top,{timeout:5000});
          assert.equal(detail.url(),before);
        };
        await openFrom(detail.locator('.timeline-detail-events').getByRole('link',{name:earlierTitle,exact:true}),()=>detail.keyboard.press('Escape'));
        await detail.goto(base+'/search?series='+fixture.seriesA+'&q='+encodeURIComponent(earlierTitle));
        await openFrom(detail.locator('.search-result').getByRole('link',{name:earlierTitle,exact:true}),()=>detail.goBack());
        assert.equal(await detail.getByRole('searchbox').inputValue(),earlierTitle);
        await detail.goto(base+'/');
        await openFrom(detail.locator('main a[href="/jump/'+earlier+'"]'),()=>detail.getByRole('button',{name:'閉じる'}).click());
        await detail.goto(base+'/jump/'+earlier);
        await detail.waitForURL(periodUrl+secondPeriod+'/events/'+earlier);
        await detail.getByRole('heading',{name:earlierTitle,exact:true}).waitFor();
        assert.deepEqual(await detail.locator('.timeline-detail-years dt').allTextContents(),['区分内年',baseTitle+' - 基準年']);
        assert.deepEqual(await detail.locator('.timeline-detail-years dd').allTextContents(),['-4','96']);
        assert.equal(await detail.locator('.timeline-detail-period a').getAttribute('href'),'/series/'+fixture.seriesA+'/timeline/periods/'+secondPeriod);
        assert.equal(await detail.locator('.timeline-detail-back').getAttribute('href'),'/series/'+fixture.seriesA+'/timeline');
        await detail.goto(periodUrl+fixture.period+'/events/'+fixture.event);
        await detail.locator('.timeline-detail-years').waitFor();
        assert.deepEqual(await detail.locator('.timeline-detail-years dd').allTextContents(),['12','12']);
        assert.equal(await detail.locator('main dt').filter({hasText:/^(relativeYears|year)$/}).count(),0);
        await detail.goto(periodUrl+referencePeriod+'/events/'+earlier);
        await detail.locator('main [role=alert]').waitFor();
        assert.equal(await detail.locator('main article').count(),0,'incorrect period route cannot display event');
        // Keep an old search result mounted when the author revokes its parent.
        await detail.goto(base+'/search?series='+fixture.seriesA+'&q='+encodeURIComponent(earlierTitle));
        const stale=detail.locator('.search-result').getByRole('link',{name:earlierTitle,exact:true});
        await stale.waitFor();
        await all.check();
        assert.equal(await choice(fixture.period).isChecked(),true);
        // An unpublished period draft edit must not affect the anonymous chronology.
        const revise = await author.request.patch(base + '/api/admin/nodes/' + referencePeriod, {
          headers: { Origin: base }, data: {
            expectedRevision: 2,
            content: { title: prefix + '-reference-period', body: '', details: { relativeYears: '-1000' } },
          },
        });
        assert.equal(revise.status(), 200, await revise.text());
        await page.reload();
        const stillPublished = table.locator('tbody tr').filter({has:page.getByRole('link',{name:prefix+'-first-event',exact:true})});
        assert.equal(await stillPublished.getByRole('rowheader').innerText(),'20','only published R=0 may drive public chronology');

        const hide = await author.request.post(base + '/api/admin/nodes/' + secondPeriod + '/visibility', {
          headers: { Origin: base },
          data: { expectedRevision: 2, isPublic: false, publicSince: null },
        });
        assert.equal(hide.status(), 200, await hide.text());
        await stale.click();
        const revoked=detail.locator('.timeline-modal[open]');
        await revoked.getByRole('alert').waitFor();
        assert.ok(!(await revoked.innerText()).includes(earlierTitle));
        assert.equal(await revoked.locator('.rich-content').count(),0);
        await detail.keyboard.press('Escape');
        await revoked.waitFor({state:'hidden'});
        await detail.close();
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
