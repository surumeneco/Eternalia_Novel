import { selectUiLanguage } from './ui-language.mjs';
/** CM-08 / AC-59: real Nuxt/Chromium anonymous ja/en interface behavior. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;

test('CM-08: header switches ja/en and preserves published author text on reload',
  {timeout:90_000}, async()=>{
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser=await chromium.launch({headless:true});
    try{
      // Without JS/hydration the visible SSR switch must not imply it works.
      const serverOnly=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
      try {
        const staticPage=await serverOnly.newPage();
        await staticPage.goto(base+'/series/'+fixture.seriesA);
        const staticSwitch=staticPage.locator('button.locale-switch');
        await staticSwitch.waitFor();
        assert.equal(await staticSwitch.isDisabled(),true,
          'SSR locale switch must be inert until Vue installs its click handler');
      } finally { await serverOnly.close(); }
      const context=await browser.newContext({viewport:{width:390,height:844}});
      const reader=await context.request.get(base+'/api/public/items/'+fixture.seriesA);
      assert.equal(reader.status(),200);
      const authoredTitle=(await reader.json()).content.title;
      const page=await context.newPage();
      await page.goto(base+'/series/'+fixture.seriesA);
      // SSR markup can precede Nuxt/Vue hydration; wait until click handlers are mounted.
      await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      await page.locator('button.locale-switch:not(:disabled)').waitFor();
      await page.locator('button.locale-switch:not(:disabled)').waitFor();
      await page.locator('html[lang="ja"]').waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'),'ja');
      assert.ok((await page.locator('main').innerText()).includes(authoredTitle));
      await selectUiLanguage(page, 'en');
      await page.locator('html[lang=\"en\"]').waitFor();
      await page.locator('html[lang="en"]').waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      assert.equal(await page.locator('#global-navigation a[href="/series/'+fixture.seriesA+'/stories"]').textContent(),'Stories');
      assert.equal(await page.locator('main a[href="/series/'+fixture.seriesA+'/settings"]').innerText(),'Worldbuilding',
        'the series page must update without a reload as well as the shared shell');
      assert.ok((await page.locator('main').innerText()).includes(authoredTitle),
        'English interface must not translate author-created content');
      await page.reload();
      await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      await page.locator('button.locale-switch:not(:disabled)').waitFor();
      await page.locator('html[lang=\"en\"]').waitFor();
      await page.locator('html[lang="en"]').waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      assert.equal(await page.locator('#global-navigation a[href="/series/'+fixture.seriesA+'/stories"]').textContent(),'Stories');
      assert.ok((await page.locator('main').innerText()).includes(authoredTitle));
      await selectUiLanguage(page, 'ja');
      await page.locator('button.locale-switch:not(:disabled)').waitFor();
      await page.locator('html[lang="ja"]').waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'),'ja');
      assert.equal(await page.locator('#global-navigation a[href="/series/'+fixture.seriesA+'/stories"]').textContent(),'ストーリー');
      assert.equal(await page.locator('main a[href="/series/'+fixture.seriesA+'/settings"]').innerText(),'設定集');
      assert.ok((await page.locator('main').innerText()).includes(authoredTitle));
      await context.close();
    }finally{await browser.close();}
  });

// A-X05: outside dismissal must not select a language or break explicit selection.
test('A-X05: locale dropdown dismisses outside on desktop and mobile', {timeout:90_000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    for (const width of [1280,390]) {
      const page=await browser.newPage({viewport:{width,height:844}});
      try {
        await page.goto(base+'/');
        const opener=page.locator('button.locale-switch:not(:disabled)');
        const menu=page.locator('#language-list');
        await opener.waitFor();
        await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        for (const locale of ['ja','en']) {
          if (await page.locator('html').getAttribute('lang') !== locale) {
            await selectUiLanguage(page,locale);
            await page.locator(`html[lang="${locale}"]`).waitFor();
          }
          await opener.click();
          await menu.waitFor({state:'visible'});
          assert.equal(await page.locator('html').getAttribute('lang'),locale,'opening is not a language change');
          await opener.click();
          await menu.waitFor({state:'hidden'});
          assert.equal(await opener.getAttribute('aria-expanded'),'false');
          assert.equal(await page.locator('html').getAttribute('lang'),locale,'closing is not a language change');
          await opener.click();
          await menu.waitFor({state:'visible'});
          // On narrow screens the dropdown overlays the heading's centre.
          // Click the left edge, outside the dropdown, with normal hit testing.
          await page.getByRole('main').getByRole('heading',{name:locale==='ja'?'シリーズ一覧':'Series list',exact:true}).click({position:{x:5,y:5}});
          await menu.waitFor({state:'hidden'});
          assert.equal(await opener.getAttribute('aria-expanded'),'false');
          assert.equal(await page.locator('html').getAttribute('lang'),locale);
          await opener.click();
          await menu.waitFor({state:'visible'});
          await page.keyboard.press('Escape');
          await menu.waitFor({state:'hidden'});
          assert.equal(await opener.evaluate(el=>document.activeElement===el),true);
          assert.equal(await page.locator('html').getAttribute('lang'),locale);
          const selected=locale==='ja'?'en':'ja';
          await selectUiLanguage(page,selected);
          await menu.waitFor({state:'hidden'});
          await page.waitForFunction(()=>document.activeElement===document.querySelector('button.locale-switch'));
          assert.equal(await opener.getAttribute('aria-expanded'),'false');
          assert.equal(await page.locator('html').getAttribute('lang'),selected);
          if(width===390){
            for(const selector of ['.nav-toggle','.aside-toggle']){
              await opener.click();
              await menu.waitFor({state:'visible'});
              const drawer=page.locator(selector);
              await drawer.click();
              await menu.waitFor({state:'hidden'});
              assert.equal(await opener.getAttribute('aria-expanded'),'false');
              assert.equal(await drawer.getAttribute('aria-expanded'),'true');
              assert.equal(await page.locator('html').getAttribute('lang'),selected);
              await opener.click();
              await menu.waitFor({state:'visible'});
              assert.equal(await drawer.getAttribute('aria-expanded'),'false');
              assert.equal(await page.locator('main').evaluate(el=>el.inert),false);
              await page.keyboard.press('Escape');
              await menu.waitFor({state:'hidden'});
            }
          }
        }
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
});
