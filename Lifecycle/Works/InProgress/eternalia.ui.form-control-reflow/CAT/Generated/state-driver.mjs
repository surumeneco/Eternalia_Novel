import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { observeFormControlConsistency } from '../../../../../../apps/web/browser-acceptance/form-control-consistency-observer.mjs';

async function enlargedFields() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.notEqual(process.env.NODE_ENV, 'production');
  const base = process.env.HTTP_BASE_URL;
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  const f = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
  const admin = '/admin/series/' + f.seriesA;
  const samples = [
    ['search', '/search?series=' + f.seriesA, '.search-filters', 3],
    ['edit-tip', admin + '/settings/tips/' + f.tip + '/edit', '.tag-add', 2],
    ['create-tip', admin + '/create/tip/' + f.category, '.tag-add', 2],
  ];
  const browser = await chromium.launch({ headless: true });
  const rows = [];
  try {
    for (const [locale, width] of [['ja', 320], ['en', 390]]) {
      const ctx = await browser.newContext({ locale, viewport: { width, height: 844 } });
      await ctx.addCookies([
        { name: 'eternalia_author', value: f.authorToken, url: base, httpOnly: true, sameSite: 'Lax' },
        { name: 'eternalia-ui-language', value: locale, url: base },
      ]);
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
      for (const [scene, path, selector, count] of samples) {
        const response = await page.goto(base + path);
        assert.equal(response?.status(), 200);
        await page.waitForFunction(() => !!document.querySelector('#__nuxt')?.__vue_app__);
        const form = page.locator('main ' + selector).first();
        await form.waitFor();
        await page.evaluate(() => document.fonts.ready);
        // C30 uses one search combobox with a reload button in the same group.
        // Measure both controls, including the label, at the enlarged font size.
        if (scene !== 'search') {
          assert.equal(await form.getByRole('combobox').count(), 1);
          assert.equal(await form.locator('input[type=search][aria-controls]').count(), 1);
          assert.equal(await form.getByRole('button').count(), 1);
        }
        const geometry = await form.evaluate((box, fieldsSelector) => {
          const scope = box.getBoundingClientRect();
          const fields = [...box.querySelectorAll(fieldsSelector)].map(el => {
            const rect = el.getBoundingClientRect();
            return { tag: el.tagName, left: rect.left, right: rect.right, height: rect.height };
          });
          return { size: getComputedStyle(document.documentElement).fontSize,
            lang: document.documentElement.lang, left: scope.left, right: scope.right,
            scroll: document.documentElement.scrollWidth, fields };
        }, scene === 'search' ? 'label, input, select' : 'label, input, select, button');
        assert.equal(geometry.size, '32px');
        assert.equal(geometry.lang, locale);
        assert.equal(geometry.fields.filter(i => i.tag !== 'LABEL').length, count);
        const fits = geometry.scroll <= width + 1 && geometry.fields.every(field =>
          field.height > 0 && field.right > field.left &&
          field.left >= Math.max(0, geometry.left) - 1 &&
          field.right <= Math.min(width, geometry.right) + 1);
        rows.push({ scene, width, ...geometry, fits });
      }
      await ctx.close();
    }
    if (process.env.FORM_MEASUREMENTS) {
      await writeFile(process.env.FORM_MEASUREMENTS, JSON.stringify(rows));
    }
    return rows.every(row => row.fits);
  } finally {
    await browser.close();
  }
}

export function createDriver() {
  return {
    async prepare() {},
    async observeState() { return {}; },
    async trigger(operation, input) {
      assert.equal(operation,'必須欄編集');
      const output = await observeFormControlConsistency(input['入力.操作']);
      assert.ok(await enlargedFields(), 'search and tag controls must fit their container');
      return output;
    },
  };
}
