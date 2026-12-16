/** Independent AC-42/68 browser observations for the revised timeline (R-08, R-13). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';

const output = 'artifacts/timeline-interaction';

async function settled(page) {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

// Check the rendered list and its clipping ancestors without asking the browser to scroll the option.
function selectedOption(input) {
  const id = input.getAttribute('aria-activedescendant');
  const option = document.getElementById(id);
  if (!option) throw new Error('The focused combobox has no active option');
  const list = option.closest('[role="listbox"]');
  const r = option.getBoundingClientRect();
  const clip = list.getBoundingClientRect();
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return {
    label: option.textContent, focused: document.activeElement === input,
    top: r.top - clip.top, bottom: r.bottom - clip.top,
    viewportHeight: clip.height, scrollTop: list.scrollTop,
    inList: r.bottom > clip.top && r.top < clip.bottom,
    centerVisible: option.contains(hit),
  };
}

function focusedLink() {
  const link = document.activeElement;
  if (!link.matches('.timeline-comparison a')) throw new Error('Unexpected focus target in comparison');
  const region = link.closest('.timeline-scroll');
  const box = region.getBoundingClientRect();
  const sticky = link.closest('tr').firstElementChild.getBoundingClientRect();
  const r = link.getBoundingClientRect();
  const left = Math.max(sticky.right, box.left, r.left);
  const right = Math.min(r.right, box.right);
  const top = Math.max(r.top, 0);
  const bottom = Math.min(r.bottom, innerHeight);
  const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
  return {
    label: link.textContent, scrollLeft: region.scrollLeft, width: r.width,
    exposedWidth: Math.max(0, right - left),
    visible: right > left && bottom > top && link.contains(hit),
  };
}

test('AC-42/68 keyboard navigation keeps the active period and focused links visible', { timeout: 180000 }, async () => {
  await mkdir(output, { recursive: true });
  const { base, browser, create, publish, ready } = await openFixture();
  const results = [];
  try {
    const root = await create('series', null, '年表のキーボード検証');
    await publish(root);
    const count = 12;
    for (let index = 0; index < count; index++) {
      const number = String(index + 1).padStart(2, '0');
      const period = await create('periodization', root, '時代' + number, '', { relativeYears: String(index * 10) });
      await publish(period);
      const event = await create('event', period, '出来事' + number, '', { year: String(-10 * index) });
      await publish(event);
    }
    for (const width of [320, 390, 768, 1280]) {
      const context = await browser.newContext({ locale: 'ja-JP', viewport: { width, height: 844 } });
      try {
        const page = await context.newPage();
        await page.goto(base + '/series/' + root + '/timeline');
        await ready(page);
        const region = page.locator('.timeline-scroll');
        const combo = region.getByRole('combobox');
        await combo.waitFor();
        const errors = [];
        page.on('pageerror', error => errors.push(String(error)));
        const report = { width, errors, options: [], links: [] };
        results.push(report);
        report.pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        const initial = await combo.inputValue();
        const headings = await region.locator('thead a').allTextContents();
        const linkOrder = await region.locator('a').evaluateAll(nodes => nodes.map(node => node.href));
        const firstYear = region.locator('tbody th').first();
        const year = await firstYear.innerText();
        await combo.click();
        await page.locator('[role="option"]').last().waitFor();
        assert.equal(await page.locator('[role="option"]').count(), count);
        for (let i = 0; i < count; i++) {
          if (i) await combo.press('ArrowDown');
          await settled(page);
          const focused = await combo.evaluate(selectedOption);
          assert.equal(focused.label, headings[i]);
          assert.equal(await region.locator('.active-option').innerText(), headings[i]);
          assert.equal(await firstYear.innerText(), year);
          report.options.push(focused);
        }
        await page.screenshot({ path: output + '/options-' + width + '.png' });
        report.returnOptions = [];
        for (let i = count - 2; i >= 0; i--) {
          await combo.press('ArrowUp');
          await settled(page);
          const option = await combo.evaluate(selectedOption);
          assert.equal(option.label, report.options[i].label);
          report.returnOptions.push(option);
        }
        await combo.press('Escape');
        assert.equal(await combo.inputValue(), initial);
        await combo.click();
        await combo.fill(report.options.at(-1).label);
        assert.equal(await page.locator('[role="option"]').count(), 1);
        await combo.press('Enter');
        report.committed = await combo.inputValue();
        assert.equal(report.committed, report.options.at(-1).label);
        assert.equal(new Set(report.options.map(item => item.label)).size, count);
        const links = await region.locator('a').count();
        assert.equal(links, 2 * count);
        for (let i = 0; i < links; i++) {
          await page.keyboard.press('Tab');
          await settled(page);
          const link = await page.evaluate(focusedLink);
          if (!link.visible && report.links.every(item => item.visible)) {
            await page.screenshot({ path: output + '/hidden-focus-' + width + '.png' });
          }
          assert.equal(await page.locator('a:focus').evaluate(a => a.href), linkOrder[i]);
          report.links.push(link);
        }
        assert.equal(new Set(report.links.map(item => item.label)).size, links);
        report.returnLinks = [];
        for (let i = links - 2; i >= 0; i--) {
          await page.keyboard.press('Shift+Tab');
          await settled(page);
          const link = await page.evaluate(focusedLink);
          assert.equal(link.label, report.links[i].label);
          report.returnLinks.push(link);
        }
        assert.equal(await combo.inputValue(), report.committed);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }
    for (const row of results) {
      const missingOptions = [...row.options, ...row.returnOptions].filter(o => !o.focused || !o.inList || !o.centerVisible).length;
      const hiddenLinks = [...row.links, ...row.returnLinks].filter(a => !a.visible).length;
      console.log({ width: row.width, missingOptions, hiddenLinks, pageOverflow: row.pageOverflow });
    }
    assert.ok(results.every(row => row.pageOverflow <= 1 &&
      [...row.options, ...row.returnOptions].every(o => o.focused && o.inList && o.centerVisible) &&
      [...row.links, ...row.returnLinks].every(a => a.visible)), 'A focused timeline target is hidden or the page overflows');
  } finally {
    await browser.close();
    await writeFile(output + '/measurements.json', JSON.stringify({
      mode: 'vue-preview', commit: process.env.GITHUB_SHA, run: process.env.GITHUB_RUN_ID, results,
    }, null, 2));
  }
});

test('R19 preview: long names, short empty table, search, touch, wrapping, resize and return', { timeout: 120000 }, async () => {
  await mkdir(output, { recursive:true });
  const { base, browser, create, publish, ready } = await openFixture();
  const rows = [];
  try {
    const series = await create('series', null, '狭幅での確認');
    await publish(series);
    for (let i = 0; i < 12; ++i) {
      const title = '区分' + String(i+1).padStart(2,'0') + ' 海辺の集落に伝わる長い暦名と観測の記録';
      await publish(await create('periodization', series, title, '', { relativeYears:String(i * 2) }));
    }
    const context = await browser.newContext({ locale:'ja-JP', hasTouch:true, viewport:{width:390,height:844} });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(base+'/series/'+series+'/timeline');
    await ready(page);
    const input = page.getByRole('combobox');
    const region = page.locator('.timeline-scroll');
    const names = await region.locator('thead a').allTextContents();
    assert.equal(names.length, 12);
    await region.locator('.timeline-empty-row').waitFor();
    const initial = await input.inputValue();
    await input.tap();
    for (const key of ['ArrowUp','ArrowDown','ArrowUp']) {
      await input.press(key);
      await settled(page);
      const o = await input.evaluate(selectedOption);
      assert.equal(o.label,key === 'ArrowUp' ? names.at(-1) : names[0]);
      assert.ok(o.focused && o.centerVisible);
      rows.push({ key, ...o });
    }
    await page.setViewportSize({ width:320, height:480 });
    await input.scrollIntoViewIfNeeded();
    await settled(page);
    const narrow = await input.evaluate(selectedOption);
    rows.push({ width:320, height:480, ...narrow });
    await page.screenshot({ path:output+'/narrow-after-resize.png' });
    assert.ok(narrow.centerVisible);
    await input.fill('一致する区分なし');
    await page.locator('.timeline-base-select [role=status]').waitFor();
    assert.equal(await input.getAttribute('aria-activedescendant'), null);
    await input.press('Enter');
    await input.press('Escape');
    assert.equal(await input.inputValue(),initial);
    await input.tap();
    await input.fill('区分11');
    const option = page.getByRole('option',{name:names[10],exact:true});
    await option.tap();
    assert.equal(await input.inputValue(),names[10]);
    assert.equal(await input.getAttribute('aria-expanded'),'false');
    assert.equal(await page.locator(':popover-open').count(),0);
    await input.tap();
    await settled(page);
    assert.equal((await input.evaluate(selectedOption)).label, names[10]);
    await input.press('Escape');
    await input.press('Tab');
    await settled(page);
    const focus = await page.evaluate(focusedLink);
    rows.push({ link:focus });
    assert.ok(focus.visible);
    await page.screenshot({ path:output+'/long-320.png' });
    await page.keyboard.press('Shift+Tab');
    await settled(page);
    assert.ok(await input.evaluate(el=>document.activeElement===el));
    await input.press('Escape');
    assert.equal(await input.inputValue(),names[10]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors,[]);
    rows.push({ tapSelection:names[10], returned:true, errors });
    await context.close();
  } finally {
    await browser.close();
    await writeFile(output+'/long-names.json', JSON.stringify({commit:process.env.GITHUB_SHA,run:process.env.GITHUB_RUN_ID,rows}, null,2));
  }
});

test('R19 preview: 36 periods, 200% text, accessible focus and two-way traversal', { timeout: 120000 }, async () => {
  await mkdir(output, { recursive: true });
  const { base, browser, create, publish, ready } = await openFixture();
  const report = { commit:process.env.GITHUB_SHA, run:process.env.GITHUB_RUN_ID,
    options:[], links:[], errors:[] };
  try {
    const series = await create('series',null,'区分数と文字拡大の確認');
    await publish(series);
    for (let i=0; i<36; ++i) {
      await publish(await create('periodization',series,'時代'+String(i+1).padStart(2,'0'),'',{ relativeYears:String(i) }));
    }
    const ctx = await browser.newContext({locale:'ja-JP', reducedMotion:'reduce', viewport:{width:640,height:450}});
    const page = await ctx.newPage();
    page.on('pageerror',e=>report.errors.push(String(e)));
    await page.goto(base+'/series/'+series+'/timeline');
    await ready(page);
    const region = page.locator('.timeline-scroll'), combo = region.getByRole('combobox');
    await combo.waitFor();
    const rootFont = () => page.locator('html').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
    report.initialFont=await rootFont();
    // Text-size stress test only. No layout or selection helpers in page context.
    await page.addStyleTag({content:'html {font-size:'+2*report.initialFont+'px !important}'});
    await settled(page);
    report.font=await rootFont();
    assert.equal(report.font,2*report.initialFont);
    report.pageOverflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    const labels=await region.locator('thead a').allTextContents();
    assert.equal(labels.length,36);
    const before=await combo.inputValue();
    await combo.click();
    const list=region.getByRole('listbox');
    await list.waitFor();
    assert.equal(await list.getByRole('option').count(),36);
    assert.equal(await list.getAttribute('id'),await combo.getAttribute('aria-controls'));
    assert.equal(await combo.getAttribute('aria-expanded'),'true');
    report.control=await combo.ariaSnapshot();
    report.list=await list.ariaSnapshot();
    const committed=list.getByRole('option',{selected:true});
    for(let i=0;i<labels.length;++i) {
      if(i) await combo.press('ArrowDown');
      await settled(page);
      const item=await combo.evaluate(selectedOption);
      report.options.push(item);
      assert.ok(item.centerVisible && item.focused && item.inList);
      assert.equal(item.label,labels[i]);
      assert.equal(await committed.textContent(),before);
    }
    await page.screenshot({path:output+'/text-200.png'});
    await combo.press('Escape');
    assert.equal(await combo.inputValue(),before);
    assert.equal(await combo.getAttribute('aria-controls'),null);
    assert.equal(await combo.getAttribute('aria-activedescendant'),null);
    assert.equal(await combo.getAttribute('aria-expanded'),'false');
    const route=labels.concat(labels.slice(0,-1).reverse());
    for(let i=0; i<route.length; ++i) {
      await page.keyboard.press(i<labels.length?'Tab':'Shift+Tab');
      await settled(page);
      const link=await page.evaluate(focusedLink);
      report.links.push(link);
      assert.equal(link.label,route[i]);
      assert.ok(link.visible);
    }
    await page.keyboard.press('Shift+Tab');
    await settled(page);
    assert.ok(await combo.evaluate(el=>el===document.activeElement));
    await combo.press('Escape');
    assert.equal(await combo.inputValue(),before);
    assert.equal(report.errors.length,0);
    await ctx.close();
  } finally {
    await browser.close();
    await writeFile(output+'/zoom.json',JSON.stringify(report,null,2));
  }
});
