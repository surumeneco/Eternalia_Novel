/** TL-03/04: common-year comparison and public-only projection through real
 * Nuxt, HTTP and disposable PostgreSQL. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('C13-2: Forward reopens the same timeline event, preserving filters, position and Back to the previous screen',
  { timeout: 60_000 }, async () => {
    const { openFixture } = await import('../tests/generated/reader-contract-driver.mjs');
    const { browser, anon, create, publish, ready } = await openFixture();
    try {
      const series = await create('series', null, fixture.prefix + '-event-history');
      const first = await create('periodization', series, '初期区分', '', { relativeYears:'0' });
      const reference = await create('periodization', series, '基準区分', '', { relativeYears:'100' });
      const period = await create('periodization', series, '比較区分', '', { relativeYears:'50' });
      const event = await create('event', period, '開港式', '海辺の式典', { year:'62' });
      for (const id of [series, first, reference, period, event]) await publish(id);
      const page = await anon.newPage();
      await page.setViewportSize({ width:390, height:540 });
      const root = base + '/series/' + series;
      await page.goto(root + '/stories');
      await ready(page);
      await page.goto(root + '/timeline');
      await ready(page);
      const filter = page.locator('.period-filter');
      const all = filter.getByRole('checkbox', { name:'すべての年代区分' });
      await all.uncheck();
      for (const id of [first, period]) await filter.locator('input[value="' + id + '"]').check();
      const combo = page.locator('#timeline-base-input');
      await combo.fill('基準区分');
      await page.getByRole('option', { name:'基準区分' }).waitFor();
      await combo.press('Enter');
      const query = page.getByRole('searchbox', { name:'出来事名' });
      await query.fill('開港');
      const area = page.locator('.timeline-scroll');
      const opener = area.getByRole('link', { name:'開港式' });
      const position = () => area.evaluate(el => [window.scrollY, el.scrollLeft, el.scrollTop]);
      await opener.evaluate(el => el.scrollIntoView({ block:'center', inline:'end', behavior:'instant' }));
      const before = await position();
      assert.ok(before[0] > 0 && before[1] > 0, 'both scroll axes are exercised');
      const dialog = page.getByRole('dialog', { name:'開港式' });
      await opener.click();
      for (const [index, close] of ['back', 'button', 'Escape', 'back', 'back'].entries()) {
        if (index === 4) {
          // Return via a newly mounted timeline, without the original dialog instance.
          await page.goBack();
          await page.waitForURL(root + '/stories');
          await page.goForward();
          await page.waitForURL(root + '/timeline');
          await ready(page);
          await query.waitFor();
          assert.equal(await page.locator('dialog.timeline-modal').count(), 0);
        }
        if (index) await page.goForward();
        assert.equal(await page.evaluate(() => history.state?.eternaliaEvent), event);
        await dialog.waitFor({ timeout:5000 });
        assert.equal(await page.locator('dialog.timeline-modal[open]').count(), 1);
        assert.deepEqual(await dialog.locator('dd').allTextContents(), ['62', '12']);
        assert.match(await dialog.innerText(), /海辺の式典/);
        if (close === 'back') await page.goBack();
        else if (close === 'button') await dialog.getByRole('button', { name:'閉じる' }).click();
        else await page.keyboard.press('Escape');
        await dialog.waitFor({ state:'hidden' });
        await page.waitForFunction(id => document.activeElement?.id === 'timeline-event-' + id, event, { timeout:5000 });
        assert.equal(page.url(), root + '/timeline');
        assert.equal(await page.evaluate(() => history.state?.eternaliaEvent), undefined);
        assert.equal(await query.inputValue(), '開港');
        assert.equal(await combo.inputValue(), '基準区分');
        assert.equal(await all.isChecked(), false);
        assert.deepEqual(await filter.locator('.period-options input:checked').evaluateAll(els => els.map(el => el.value)), [first, period]);
        assert.deepEqual(await position(), before);
      }
      await page.reload();
      await ready(page);
      assert.equal(await query.inputValue(), '');
      assert.equal(await combo.inputValue(), '初期区分');
      assert.ok(await all.isChecked());
      await page.goBack();
      await page.waitForURL(root + '/stories');
      assert.equal(page.url(), root + '/stories');
      assert.equal(await page.locator('dialog.timeline-modal').count(), 0);
    } finally { await browser.close(); }
  });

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
        const eventSearch=page.getByRole('searchbox',{name:'出来事名'});
        await eventSearch.fill('  EARLY-event  ',{timeout:5000});
        assert.deepEqual(await table.locator('tbody td a').allTextContents(),[earlierTitle]);
        assert.deepEqual(await common.locator('td .event-year').allTextContents(),['-4','96']);
        assert.equal(await combo.inputValue(),baseTitle);
        await combo.fill(secondPeriodTitle);
        await combo.press('Enter');
        assert.deepEqual(await years(),['-4']);
        assert.equal(await eventSearch.inputValue(),'  EARLY-event  ');
        await eventSearch.fill('no matching event');
        assert.equal(await table.locator('thead th').count(),3);
        assert.equal(await table.locator('.timeline-empty-row td').count(),2);
        assert.equal(await table.locator('tbody a').count(),0);
        assert.ok(await page.locator('main [role=status]').filter({hasText:'0'}).isVisible());
        await eventSearch.fill('');
        assert.equal(await combo.inputValue(),secondPeriodTitle);
        await combo.fill(baseTitle);
        await combo.press('Enter');
        assert.deepEqual(await table.locator('tbody td a').allTextContents(), expectedTitles);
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
        const published=await (await reader.request.get(base+'/api/public/items/'+earlier)).json();
        async function checkYears(dialog,period,local,baseYear){
          const years=dialog.locator('.timeline-detail-years');
          assert.deepEqual(await years.locator('dd').allTextContents(),[local,baseYear]);
          assert.deepEqual(await years.locator('dt').evaluateAll(nodes=>nodes.map(node=>{const copy=node.cloneNode(true);copy.querySelector('.visually-hidden').remove();return copy.textContent.trim();})),
            [period,baseTitle]);
          assert.deepEqual(await years.locator('dt .visually-hidden').allTextContents(),['区分内年','基準年']);
        }
        const checkDates=async dialog=>{
          assert.deepEqual(await dialog.locator('time').evaluateAll(nodes=>nodes.map(n=>n.dateTime)),
            [published.publicSince,published.publishedAt].map(d=>new Date(d).toISOString()));
          assert.equal(await dialog.locator('.author-edit-link').count(),0);
        };
        await eventSearch.fill('early');
        for(const how of ['button','Escape','back']){
          await opener.focus();await opener.press('Enter');
          const dialog=page.locator('.timeline-modal[open]');
          await dialog.getByRole('heading',{name:earlierTitle,exact:true}).waitFor();
          await checkYears(dialog,secondPeriodTitle,'-4','96');
          await checkDates(dialog);
          if(how==='button')await dialog.getByRole('button',{name:'閉じる'}).click();
          else if(how==='Escape')await page.keyboard.press('Escape');
          else await page.goBack();
          await dialog.waitFor({state:'hidden'});
          await page.waitForFunction(()=>document.activeElement?.matches('.timeline-comparison td a'));
          assert.ok(await opener.evaluate(el=>el===document.activeElement));
          assert.equal(await combo.inputValue(),baseTitle);
          assert.equal(await filter.locator('.period-options input:checked').count(),2);
          assert.equal(await eventSearch.inputValue(),'early');
          assert.equal(await all.isChecked(),false);
        }
        // R20/R21: published detail pages expose semantic year labels and
        // preserve the local/common-year distinction, including missing R.
        const detail=await reader.newPage();
        const periodUrl=base+'/series/'+fixture.seriesA+'/timeline/periods/';
        await detail.goto(periodUrl+secondPeriod);
        await detail.getByRole('heading',{name:secondPeriodTitle,exact:true}).waitFor();
        assert.equal(await detail.locator('.timeline-detail-back .bi-arrow-left[aria-hidden="true"]').count(),1);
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
          await checkYears(dialog,secondPeriodTitle,'-4','96');
          assert.equal(detail.url(),before);
          await checkDates(dialog);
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
        const canonical=periodUrl+secondPeriod+'/events/'+earlier;
        const direct=detail.locator('main .timeline-modal:modal');
        const hydrationErrors=[];
        detail.on('console',message=>{
          if (/hydration.*mismatch/i.test(message.text())) hydrationErrors.push(message.text());
        });
        for(const path of [canonical,base+'/jump/'+earlier]){
          const response=await detail.goto(path);
          assert.equal(response.status(),200);
          await detail.waitForURL(canonical);
          await direct.getByRole('heading',{name:earlierTitle,exact:true}).waitFor({timeout:5000});
          assert.ok(await detail.locator('.timeline-comparison').isVisible());
          await checkYears(direct,secondPeriodTitle,'-4','96');
          assert.equal(await direct.locator('.timeline-detail-period a').getAttribute('href'),'/series/'+fixture.seriesA+'/timeline/periods/'+secondPeriod);
          await checkDates(direct);
          if(path===canonical)await detail.keyboard.press('Escape');
          else await direct.getByRole('button',{name:'閉じる'}).click();
          await detail.waitForURL(base+'/series/'+fixture.seriesA+'/timeline');
          await detail.waitForFunction(href=>document.activeElement?.href===href,canonical,{timeout:5000});
          assert.equal(await direct.count(),0);
        }
        assert.deepEqual(hydrationErrors,[]);
        const noScript=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:740}});
        await noScript.goto(canonical);
        const documentDialog=noScript.locator('main .timeline-modal[open]');
        assert.ok(await documentDialog.getByRole('heading',{name:earlierTitle,exact:true}).isVisible());
        await documentDialog.locator('a[href="/series/'+fixture.seriesA+'/timeline"]').click();
        await noScript.waitForURL(base+'/series/'+fixture.seriesA+'/timeline');
        await noScript.close();
        await detail.goto(periodUrl+fixture.period+'/events/'+fixture.event);
        await direct.waitFor();
        await checkYears(direct,baseTitle,'12','12');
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
        for(const path of [canonical,base+'/jump/'+earlier]){
          assert.equal((await detail.goto(path)).status(),404);
          assert.equal(await detail.locator('main dialog,main .timeline-comparison').count(),0);
          assert.ok(!(await detail.locator('main').innerText()).includes(earlierTitle));
        }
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
