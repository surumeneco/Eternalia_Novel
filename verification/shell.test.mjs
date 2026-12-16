/** Supplemental checks for UX-05, AC-85/86 and X04–06. No draft is promoted here. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {openFixture} from '../apps/web/tests/generated/reader-contract-driver.mjs';
import {selectUiLanguage} from '../apps/web/browser-acceptance/ui-language.mjs';
const output='artifacts/shell';
const settled=async page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
const inspect=()=> {
  const header=document.querySelector('.site-header').getBoundingClientRect();
  const main=document.querySelector('main');
  return { width:header.width, height:header.height, mainTop:main.getBoundingClientRect().top+scrollY,
    lang:document.documentElement.lang,inert:main.inert,footer:document.querySelector('.site-footer').inert,
    left:document.querySelector('.aside-toggle').ariaExpanded, right: document.querySelector('.nav-toggle').ariaExpanded,
    locale:document.querySelector('.locale-switch').ariaExpanded };
};
for(const width of [320,390,768,1280]) test('X04–06: header dimensions, drawer switch, language and browser Back at '+width,{timeout:120000},async()=>{
  await mkdir(output,{recursive:true});
  const {base,browser,f,ready}=await openFixture();
  const report={width,commit:process.env.GITHUB_SHA,run:process.env.GITHUB_RUN_ID,measurements:[],errors:[]};
  try {
    const ctx=await browser.newContext({viewport:{width,height:844},locale:'ja-JP',hasTouch:true});
    const page=await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>report.errors.push(String(e)));
    const root='/series/'+f.seriesA;
    await page.goto(base+root);
    await ready(page);
    const opener=page.locator('button.locale-switch:not(:disabled)'),menu=page.locator('#language-list');
    const left=page.locator('.aside-toggle'),right=page.locator('.nav-toggle');
    await opener.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    for(const lang of ['ja','en']){
      if(await page.locator('html').getAttribute('lang')!==lang) await selectUiLanguage(page,lang);
      await settled(page);
      const baseline=await page.evaluate(inspect);
      report.measurements.push({step:'closed',...baseline});
      assert.equal(baseline.lang,lang);
      const verify=async(step,drawer='none',locale=false)=>{
        await settled(page);
        const now=await page.evaluate(inspect);
        report.measurements.push({step,...now});
        for (const k of ['width','height','mainTop']) assert.ok(Math.abs(now[k]-baseline[k])<=1,JSON.stringify({step,k,baseline,now}));
        assert.equal(now.lang,lang);
        assert.equal(now.inert,drawer!=='none');
        assert.equal(now.footer,drawer!=='none');
        assert.equal(now.left,String(drawer==='left'));
        assert.equal(now.right,String(drawer==='right'));
        assert.equal(now.locale,String(locale));
      };
      await opener.tap();await menu.waitFor();
      await verify('language','none',true);
      const name=lang==='en'?'English':'日本語';
      assert.equal(await menu.getByRole('button',{name,exact:true}).getAttribute('aria-pressed'),'true');
      await page.keyboard.press('Escape');
      await verify('cancel');
      assert.ok(await opener.evaluate(el=>document.activeElement===el));
      if(await left.isVisible() && await right.isVisible()) {
        assert.ok((await left.boundingBox()).x < (await right.boundingBox()).x);
        for (const [key,button] of [['left',left],['right',right],['left',left]]) {
          await button.tap();
          await verify('switch-'+key,key);
          const panel=page.locator(key==='left'?'#updates-aside':'#global-navigation');
          assert.ok(await panel.evaluate(el=>{
            const first=[...el.querySelectorAll('button,a[href],[tabindex]')].find(n=>n.tabIndex>=0&&!n.disabled&&!n.closest('[inert]')&&n.getClientRects().length);
            return document.activeElement===(first??el);
          }));
        }
        await left.tap();
        await verify('same-trigger-close');
        assert.ok(await left.evaluate(el=>document.activeElement===el));
        await right.tap();
        await opener.tap();
        await verify('drawer-to-language','none',true);
        await left.tap();
        await verify('language-to-drawer','left');
        await page.keyboard.press('Escape');
        await verify('drawer-cancel');
      }
      // A real history navigation while the popup remains open. No click outside it.
      const story=root+'/stories';
      if (!await page.locator('#global-navigation a[href="'+story+'"]').isVisible()) await right.tap();
      await page.locator('#global-navigation a[href="'+story+'"]').click();
      await page.waitForURL(url=>url.pathname===story);
      await opener.click(); await menu.waitFor();
      await page.goBack();
      await page.waitForURL(url=>url.pathname===root);
      await menu.waitFor({state:'detached'});
      await opener.waitFor();
      await verify('history-back');
    }
    assert.deepEqual(report.errors,[]);
  } finally {
    await writeFile(output+'/header-'+width+'.json',JSON.stringify(report,null,2));
    await browser.close();
  }
});
