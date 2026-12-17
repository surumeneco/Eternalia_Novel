import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../apps/web/tests/generated/reader-contract-driver.mjs';

// Supplementary browser measurements. The official observer and oracle stay untouched.
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
const out = 'artifacts/viewport';
async function contextFor(browser,width,height,size) {
  const context = await browser.newContext({locale:'ja-JP',viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const page = await context.newPage();
  page.setDefaultTimeout(8500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Page.setFontSizes',{fontSizes:{standard:size}});
  return {page,context};
}
function measure(kind) {
  const region=document.querySelector('.timeline-scroll'), input=region.querySelector('[role=combobox]');
  const el=kind==='link' ? document.activeElement : document.getElementById(input.getAttribute('aria-activedescendant'));
  const frame=kind==='link'?region:el.closest('[role=listbox]');
  const a=el.getBoundingClientRect(), b=frame.getBoundingClientRect();
  const frozen=kind==='link'?el.closest('tr')?.firstElementChild.getBoundingClientRect().right:0;
  const left=Math.max(0,a.left,b.left,frozen??0),right=Math.min(a.right,b.right,innerWidth);
  const top=Math.max(0,b.top,a.top),bottom=Math.min(a.bottom,b.bottom,innerHeight);
  const x=(left+right)/2,y=(top+bottom)/2;
  const hit=right>left && bottom>top && el.contains(document.elementFromPoint(x,y));
  return {kind,hit,left,right,top,bottom,frozen,scrollLeft:region.scrollLeft,name:el.innerText,role:el.getAttribute('role')||el.tagName,
    year:region.querySelector('tbody th').innerText,selected:input.value,rootSize:getComputedStyle(document.documentElement).fontSize,
    outside:document.documentElement.scrollWidth-innerWidth};
}
test('TL-03/04: public read, touch, keyboard traversal, text size and cancellation', {timeout:200000}, async t=>{
  const {base,browser,create,publish,ready}=await openFixture();
  await mkdir(out,{recursive:true});
  try {
    const root=await create('series', null,'時系列 '+randomUUID());
    await publish(root);
    const periods=[],events=[];
    for(let i=0;i<16;i++){
      const title='時代'+String(i+1).padStart(2,'0')+(i===7?'長い区分名'.repeat(6):'');
      const era=await create('periodization',root,title,'',{relativeYears:String(i*10)});
      await publish(era);
      const event='出来事'+String(i+1).padStart(2,'0')+(i===7?'長い出来事名'.repeat(5):'');
      await publish(await create('event',era,event,'',{year:String(5-i*10)}));
      periods.push(title); events.push(event);
    }
    const secret='未公開'+randomUUID();
    await create('periodization',root,secret,'',{relativeYears:'270'});
    for(const [width,height,font] of [[320,640,16],[390,844,16],[768,768,32],[1280,800,32],[390,844,32],[320,640,32]]) {
      const name=[width,height,font].join('-');
      await t.test(name, async()=>{
        const {page,context}=await contextFor(browser,width,height,font);
        const rows=[],errors=[];
        page.on('pageerror',e=>errors.push(String(e)));
        try {
          await page.goto(base+'/series/'+root+'/timeline');
          await ready(page);
          const box=page.locator('#timeline-base-input'), region=page.locator('.timeline-scroll');
          const year=region.locator('tbody th').first();
          await box.waitFor();
          assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize),font+'px');
          assert.equal(await year.innerText(),'5');
          assert.equal(await box.inputValue(),periods[0]);
          assert.equal((await page.content()).includes(secret),false);
          await box.tap();
          await page.getByRole('listbox').waitFor();
          await box.fill('時代16');
          await page.getByRole('option',{name:periods.at(-1),exact:true}).tap();
          await frame(page);
          assert.equal(await box.inputValue(),periods.at(-1));
          assert.equal(await year.innerText(),'-145');
          await box.tap();
          await box.fill('時代01');
          await box.press('Enter');
          assert.equal(await year.innerText(),'5');
          await box.tap();
          for(let i=0;i<periods.length;i++){
            if(i) await page.keyboard.press('ArrowDown');
            await frame(page);
            const r=await page.evaluate(measure,'option'); rows.push(r);
            assert.equal(r.name,periods[i]);
            assert.equal(r.year,'5');
          }
          await box.press('Escape');
          assert.equal(await box.inputValue(),periods[0]);
          const order=periods.concat(events);
          for(const [key,indices] of [['Tab',order],['Shift+Tab',order.slice(0,-1).reverse()]]){
            for(const expected of indices){
              await page.keyboard.press(key);
              await frame(page);
              const r=await page.evaluate(measure,'link'); rows.push(r);
              assert.equal(r.name,expected);
              assert.equal(r.selected,periods[0]);
              assert.equal(r.year,'5');
            }
          }
          const failed=rows.filter(r=>!r.hit||r.outside>1);
          console.log(name,rows.length,'moves,',failed.length,'obscured or overflowing');
          assert.deepEqual(errors,[]);
          assert.equal(failed.length,0,JSON.stringify(failed[0]));
        } finally {
          await writeFile(out+'/'+name+'.json',JSON.stringify({width,height,font,rows,errors}));
          await page.screenshot({path:out+'/'+name+'.png'});
          await context.close();
        }
      });
    }
  } finally { await browser.close(); }
});
