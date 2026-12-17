/** TL-03/04. Inspect the live viewport without scrolling the observed element into view. */
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';

function readTarget({ option, year, selected, expectedId }) {
  const region = document.querySelector('.timeline-scroll');
  const combo = region.querySelector('[role=combobox]');
  const focused = document.activeElement;
  const target = option ? document.getElementById(combo.getAttribute('aria-activedescendant')) : focused;
  if (!target || !region.contains(target)) throw new Error('No target in comparison');
  const selectedNow = option ? region.querySelector('[role=option][aria-selected=true]')?.id ?? null : combo.value;
  const bounds = target.getBoundingClientRect();
  const clip = (option ? target.closest('[role=listbox]') : region).getBoundingClientRect();
  const edge = option ? clip.left : target.closest('tr').firstElementChild.getBoundingClientRect().right;
  const left = Math.max(0, bounds.left, clip.left, edge);
  const right = Math.min(bounds.right, clip.right, innerWidth);
  const top = Math.max(0, bounds.top, clip.top);
  const bottom = Math.min(innerHeight, bounds.bottom, clip.bottom);
  const x = option ? (bounds.left + bounds.right) / 2 : (left + right) / 2;
  const y = option ? (bounds.top + bounds.bottom) / 2 : (top + bottom) / 2;
  const id = option ? target.id : target.href;
  return {
    id, expectedId,
    match: id === expectedId && (!option || target === region.querySelector('.active-option')),
    retained: selectedNow === selected && region.querySelector('tbody th').innerText === year,
    focus: focused === combo ? '基準入力' : focused.matches('a') ? 'リンク' : focused.tagName,
    visible: x > left && x < right && y > top && y < bottom &&
      target.contains(document.elementFromPoint(x, y)) && document.documentElement.scrollWidth <= innerWidth + 1,
    left, right, top, bottom, scrollLeft: region.scrollLeft,
  };
}

async function traverse(page, option, count, exerciseFilter) {
  const region = page.locator('.timeline-scroll');
  const combo = region.getByRole('combobox');
  await combo.click();
  await region.getByRole('option').last().waitFor();
  if (option && exerciseFilter) {
    // Resolve a candidate after filtering, then cancel. Reopening must expose
    // the original selection again. No scrollIntoView on any measured option.
    const value = await region.locator('[role=option][aria-selected=true]').getAttribute('id');
    const year = await region.locator('tbody th').first().innerText();
    const hit = region.getByRole('option').nth(1);
    const expectedId = await hit.getAttribute('id');
    await combo.fill(await hit.innerText());
    await page.waitForFunction(id => document.querySelector('[role=combobox]')?.getAttribute('aria-activedescendant') === id, expectedId);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const filtered = await page.evaluate(readTarget, { option, year, selected: null, expectedId });
    if (!filtered.match || !filtered.visible || !filtered.retained || filtered.focus !== '基準入力')
      throw new Error('Filtered option lost: ' + JSON.stringify(filtered));
    await combo.press('Escape');
    await combo.click();
    await region.locator('[role=option][aria-selected=true]').waitFor();
    if (await region.locator('[role=option][aria-selected=true]').getAttribute('id') !== value)
      throw new Error('Reopening the list changed the committed basis');
  }
  if (!option) await combo.press('Escape');
  const selected = option
    ? await region.locator('[role=option][aria-selected=true]').getAttribute('id')
    : await combo.inputValue();
  const year = await region.locator('tbody th').first().innerText();
  const order = await region.locator(option ? '[role=option]' : 'a')
    .evaluateAll((nodes, option) => nodes.map(node => option ? node.id : node.href), option);
  if (order.length !== (option ? count : count * 2) || new Set(order).size !== order.length ||
      !selected || !year || (option && order[0] !== selected)) throw new Error('Invalid public timeline fixture');
  const rows = [];
  async function sample(index, key) {
    if (key) await page.keyboard.press(key);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    rows.push({ key, ...await page.evaluate(readTarget, { option, year, selected, expectedId: order[index] }) });
  }
  for (let i = 0; i < order.length; i++) await sample(i, option ? (i ? 'ArrowDown' : null) : 'Tab');
  for (let i = order.length - 2; i >= 0; i--) await sample(i, option ? 'ArrowUp' : 'Shift+Tab');
  return rows;
}

export async function measureKeyboard(action, { enlarged = false, extended = false } = {}) {
  if (!['候補移動', 'リンク移動'].includes(action)) throw new Error('Unknown movement');
  const option = action === '候補移動';
  const kind = option ? 'option' : 'link';
  const { base, browser, create, publish, ready } = await openFixture();
  const snapshots = [];
  try {
    const root = await create('series', null, '年表-' + randomUUID());
    await publish(root);
    const count = 12;
    for (let i = 0; i < count; i++) {
      const n = String(i + 1).padStart(2, '0');
      const suffix = extended ? '・折り返して表示する長い名称' : '';
      const era = await create('periodization', root, '時代' + n + suffix, '', { relativeYears: String(i * 10) });
      await publish(era);
      await publish(await create('event', era, '出来事' + n + suffix, '', { year: String(-10 * i) }));
    }
    for (const width of [320, 390, 768, 1280]) {
      const context = await browser.newContext({ locale: 'ja-JP', viewport: { width, height: 844 } });
      try {
        const page = await context.newPage();
        if (enlarged) {
          const client = await context.newCDPSession(page);
          await client.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
        }
        const errors = [];
        page.on('pageerror', error => errors.push(String(error)));
        await page.goto(base + '/series/' + root + '/timeline');
        await ready(page);
        if (enlarged && await page.evaluate(() => getComputedStyle(document.documentElement).fontSize) !== '32px')
          throw new Error('The requested enlarged text setting is not active');
        const rows = await traverse(page, option, count, extended);
        if (errors.length) throw new Error(errors.join('\n'));
        snapshots.push({ width, rows });
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  const folder = process.env.RD12_MEASUREMENTS;
  if (folder) {
    await mkdir(folder, { recursive: true });
    await writeFile(folder + '/' + kind + (extended ? '-domain' : '') + '.json', JSON.stringify(snapshots, null, 2));
  }
  return snapshots;
}

export async function observeKeyboard(action, options) {
  const snapshots = await measureKeyboard(action, options);
  const all = snapshots.flatMap(item => item.rows);
  const focus = new Set(all.map(row => row.focus));
  return {
    '出力.対象一致': all.every(row => row.match),
    '出力.基準維持': all.every(row => row.retained),
    '出力.焦点': focus.size === 1 ? all[0].focus : '不一致',
    '出力.可視': all.every(row => row.visible),
  };
}
