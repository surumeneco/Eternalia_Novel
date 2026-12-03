import { chromium } from 'playwright';
import assert from 'node:assert/strict';

// Actual Nuxt/Chromium, with a controlled 503 at the public HTTP boundary.
// The application and DOM are never stubbed. No product-internal state is read.
export function createDriver() {
  let browser, page;
  const aside = () => page.locator('#updates-aside');
  const messages = {
    読込: ['更新情報を読み込んでいます。', '読み込み中です。'],
    空: ['新着・更新情報はありません。', '公開された更新情報はありません。'],
    失敗: ['更新情報を取得できませんでした。'],
  };
  async function display() {
    const visible = [];
    for (const [kind, labels] of Object.entries(messages)) {
      for (const label of labels) {
        if (await aside().getByText(label, {exact:true}).isVisible()) { visible.push(kind); break; }
      }
    }
    if (await aside().locator('ol.recent-aside-list').isVisible()) visible.push('一覧');
    return visible.length === 1 ? visible[0] : 'その他';
  }
  const nextFrame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return {
    async prepare() {
      assert.match(process.env.HTTP_BASE_URL || '', /^http:\/\/127\.0\.0\.1:\d+$/);
      browser = await chromium.launch({headless:true});
      try {
        page = await browser.newPage({viewport:{width:1280,height:900}});
        const response = await page.goto(process.env.HTTP_BASE_URL + '/search');
        assert.equal(response?.status(), 200);
        await aside().waitFor();
        await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        assert.equal(await page.locator('html').getAttribute('lang'), 'ja');
        assert.ok(['空','一覧'].includes(await display()), 'initial real public feed is settled');
      } catch(error) { await browser.close(); throw error; }
    },
    async observeState() { return {}; },
    async trigger(name) {
      let release, entered;
      const held = new Promise(resolve => { release = resolve; });
      const requested = new Promise(resolve => { entered = resolve; });
      try {
        assert.equal(name, '再取得失敗');
        await page.route('**/api/public/recent', async route => {
          entered();
          await held;
          await route.fulfill({status:503,contentType:'application/json',body:'{"message":"offline"}'});
        });
        const failed = page.waitForResponse(r => r.url().endsWith('/api/public/recent') && r.status() === 503);
        await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
        await Promise.race([requested, page.waitForTimeout(10000).then(() => { throw Error('public recent request not observed'); })]);
        await nextFrame();
        const pending = await display();
        release();
        await failed;
        await page.waitForFunction(() => {
          const text = document.querySelector('#updates-aside')?.innerText ?? '';
          return !text.includes('更新情報を読み込んでいます。') && !text.includes('読み込み中です。');
        });
        await nextFrame();
        const after = await display();
        const output = {'出力.取得中表示':pending,'出力.失敗後表示':after};
        console.log('A-X02 actual browser observation:',JSON.stringify(output));
        return output;
      } finally { release?.(); await browser.close(); }
    },
  };
}
