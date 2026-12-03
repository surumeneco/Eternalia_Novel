import { chromium } from 'playwright';
import assert from 'node:assert/strict';

// Real built Nuxt page and Chromium. No DOM injection or stub state.
export function createDriver() {
  let browser, page, state;
  const opener = () => page.locator('button.locale-switch:not(:disabled)');
  const menu = () => page.locator('#language-list');
  async function readLocale() {
    const value = await page.locator('html').getAttribute('lang');
    assert.ok(value === 'ja' || value === 'en', `Unexpected UI locale: ${value}`);
    return {'状態.言語': value};
  }
  async function readExpanded() {
    const shown = await menu().isVisible();
    assert.equal(await opener().getAttribute('aria-expanded'), String(shown), 'DOM and aria-expanded disagree');
    return shown;
  }
  async function close() { if (browser) await browser.close(); }
  return {
    async prepare(pre) {
      assert.match(process.env.HTTP_BASE_URL || '', /^http:\/\/127\.0\.0\.1:\d+$/, 'real isolated Nuxt server required');
      browser = await chromium.launch({headless:true});
      try {
        page = await browser.newPage({viewport:{width:1280,height:900}});
        await page.goto(process.env.HTTP_BASE_URL + '/');
        await opener().waitFor();
        await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        const requested = pre['状態.言語'];
        if ((await readLocale())['状態.言語'] !== requested) {
          await opener().click();
          await menu().getByRole('button',{name:requested === 'ja' ? '日本語' : 'English',exact:true}).click();
          await page.locator(`html[lang="${requested}"]`).waitFor();
        }
        await opener().click();
        await menu().waitFor({state:'visible'});
        assert.equal(await readExpanded(),true,'precondition: actual dropdown opened');
        state = await readLocale();
        assert.deepEqual(state,pre,'precondition: actual locale');
      } catch(error) { await close(); throw error; }
    },
    async observeState() { return state; },
    async trigger(name) {
      try {
        assert.equal(name,'展開中外側クリック');
        await page.getByRole('main').getByRole('heading',{name:'Eternalia',exact:true}).click();
        // Observe the settled DOM on the next frame after the real click.
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
        const expanded = await readExpanded();
        state = await readLocale();
        const output = {'出力.展開':expanded,'出力.言語':state['状態.言語']};
        console.log('A-X05 actual browser observation:',JSON.stringify(output));
        return output;
      } finally { await close(); }
    },
  };
}
