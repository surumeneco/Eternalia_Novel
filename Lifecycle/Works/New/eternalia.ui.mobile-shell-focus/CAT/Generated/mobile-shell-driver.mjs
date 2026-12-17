import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

export function createDriver() {
  let browser, page, state;
  const toggle = kind => page.locator(kind === '主' ? '.nav-toggle' : '.aside-toggle');
  const panel = kind => page.locator(kind === '主' ? '#global-navigation' : '#updates-aside');
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const active = element => element.evaluate(el => el === document.activeElement);
  async function read() {
    const primary = await toggle('主').getAttribute('aria-expanded') === 'true';
    const secondary = await toggle('副').getAttribute('aria-expanded') === 'true';
    assert.ok(!(primary && secondary), 'overlays must be exclusive');
    return { '状態.メニュー': primary ? '主' : secondary ? '副' : '閉' };
  }
  async function cycle(kind) {
    // Observe both directions from the actual initial focus. Include the opener.
    const inside = () => panel(kind).evaluate(el => el.contains(document.activeElement));
    assert.ok(await inside());
    const start = await page.evaluateHandle(() => document.activeElement);
    const count = await panel(kind).locator('a[href]:visible, button:enabled:visible, [tabindex="0"]:visible').count();
    for (const key of ['Tab','Shift+Tab']) {
      let reachedOpener = false;
      for (let i = 0; i <= count; i++) {
        await page.keyboard.press(key);
        const opener = await active(toggle(kind));
        reachedOpener ||= opener;
        assert.ok(opener || await inside());
      }
      assert.ok(reachedOpener);
      if (count) assert.ok(await start.evaluate(el => el === document.activeElement));
    }
  }
  return {
    async prepare(pre) {
      const base = process.env.HTTP_BASE_URL;
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
      assert.notEqual(process.env.NODE_ENV, 'production');
      assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
      const f = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
      browser = await chromium.launch({headless:true});
      try {
        page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
        await page.goto(base + '/series/' + f.seriesA);
        await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        await page.waitForLoadState('networkidle');
        const kind = pre['状態.メニュー'];
        if (kind !== '閉') await toggle(kind).click();
        await settle();
        state = await read();
        assert.deepEqual(state, pre);
      } catch (error) { await browser.close(); throw error; }
    },
    async observeState() { return state; },
    async trigger(name,input) {
      try {
        assert.equal(name,'メニュー操作');
        const prior = state['状態.メニュー'];
        const action = input['入力.操作'];
        switch (action) {
          case '主切替': case '副切替': await toggle(action[0]).click(); break;
          case '取消': await page.keyboard.press('Escape'); break;
          case '背景':
            if (prior === '閉') await page.locator('main h1').first().click();
            else {
              const point = await page.evaluate(() => {
                for (let y = innerHeight - 8; y > 0; y -= 16)
                  for (let x = 8; x < innerWidth; x += 12)
                    if (document.elementFromPoint(x,y)?.classList.contains('mobile-menu-backdrop')) return {x,y};
              });
              assert.ok(point, 'backdrop must have an operable region');
              await page.touchscreen.tap(point.x,point.y);
            }
            break;
          case '広幅化': await page.setViewportSize({width:1280,height:844}); break;
          case '循環':
            if (prior !== '閉') await cycle(prior);
            else await page.keyboard.press('Tab');
            break;
          default: throw new Error('Unknown mobile action');
        }
        await settle();
        state = await read();
        const current = state['状態.メニュー'];
        if (current !== '閉') assert.ok(await panel(current).evaluate(el => el.contains(document.activeElement)));
        if (prior !== '閉' && current === '閉' && action !== '広幅化') assert.ok(await active(toggle(prior)));
        return {'出力.背景操作可': await page.locator('#main-content').evaluate(el => !el.inert), '出力.表示':current};
      } finally { await browser.close(); }
    },
  };
}
