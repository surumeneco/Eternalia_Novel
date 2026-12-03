import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
export function createDriver(){
  let browser, page;
  return {
    async prepare(){
      browser=await chromium.launch({headless:true, ...(process.env.CAT_CHROMIUM_EXECUTABLE_PATH ? {executablePath:process.env.CAT_CHROMIUM_EXECUTABLE_PATH} : {})});
      try {
        page=await browser.newPage({reducedMotion:'reduce'});
        await page.setContent('<a href="#end">Anchor</a><div style="height:2000px"></div><p id="end">Destination</p>');
        await page.addStyleTag({content:await readFile('apps/web/app/assets/css/eternalia.css','utf8')});
        assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
      } catch(error){await browser.close();throw error;}
    },
    async observeState(){return {};},
    async trigger(name){
      try {
        assert.equal(name,'スクロール方式確認');
        const style=await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior);
        assert.ok(['auto','smooth'].includes(style),'unexpected computed style '+style);
        const output={'出力.方式':style==='auto'?'即時':'滑らか'};
        console.log('A-DS12 computed root scrolling:',JSON.stringify({style,output,browser:browser.version()}));
        return output;
      } finally { await browser.close(); }
    }
  };
}
