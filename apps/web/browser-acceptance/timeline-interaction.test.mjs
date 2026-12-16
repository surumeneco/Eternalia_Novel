/** Independent AC-42/68 browser observations for the revised timeline (R-08, R-13). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';

import { showTimelineLink, showTimelineOption, installTimelineTrial } from './timeline-interaction-proposal.mjs';

const trial = process.env.TIMELINE_INTERACTION_MODE === 'proposal';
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
        if (trial) {
          await page.evaluate('(' + installTimelineTrial.toString() + ')(' +
            showTimelineOption.toString() + ',' + showTimelineLink.toString() + ')');
        }
        const report = { width, options: [], links: [] };
        results.push(report);
        report.pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        const initial = await combo.inputValue();
        await combo.click();
        await page.locator('[role="option"]').last().waitFor();
        assert.equal(await page.locator('[role="option"]').count(), count);
        for (let i = 0; i < count; i++) {
          if (i) await combo.press('ArrowDown');
          await settled(page);
          report.options.push(await combo.evaluate(selectedOption));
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
      mode: trial ? 'proposal' : 'original', commit: process.env.GITHUB_SHA, run: process.env.GITHUB_RUN_ID, results,
    }, null, 2));
  }
});
