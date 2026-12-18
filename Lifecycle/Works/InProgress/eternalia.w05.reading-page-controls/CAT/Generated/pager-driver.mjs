import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { PostgresLibraryService } = require(resolve(process.cwd(), 'apps/api/dist/postgres-library.service.js'));
const { createNode, publishNode, newLibrary } = require('@eternalia/contracts');

// Read actual browser content and position. A missing lower control is an
// observed null, not a setup failure or a fabricated interaction.
export function createDriver() {
  let browser, page, chapterUrl;
  const nav = i => page.locator('.rich-content .reading-pages').nth(i);
  const control = (i, direction) => nav(i).getByRole('button', {name:direction==='next'?'次のページ':'前のページ',exact:true});
  async function counter(i) {
    if (!(await nav(i).count())) return [null,null];
    const live=nav(i).locator('[aria-live]');
    if (!(await live.count()) || !(await live.isVisible())) return [null,null];
    const match = /^(\d+)\s*\/\s*(\d+)$/.exec((await live.innerText()).trim());
    return match ? [Number(match[1]),Number(match[2])] : [null,null];
  }
  async function bodyPage() {
    const body=page.locator('.rich-content .rich-body');
    if (await body.count()!==1) return null;
    const match=/^CAT page (\d+):/.exec(await body.innerText());
    return match?Number(match[1]):null;
  }
  async function visibleReturn() {
    const button=control(0,'previous');
    if (await button.count()!==1 || !(await button.isEnabled())) return false;
    // Deliberately no scroll or focus here: navigation must reveal the upper bar.
    return button.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth;});
  }
  return {
    async prepare(_pre,input) {
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
      assert.notEqual(process.env.NODE_ENV,'production');
      const db=new URL(process.env.DATABASE_URL);
      assert.equal(db.hostname,'127.0.0.1'); assert.equal(db.pathname,'/eternalia_locale');
      assert.match(process.env.HTTP_BASE_URL??'',/^http:\/\/127\.0\.0\.1:\d+$/);
      const ids=Array.from({length:4},()=>randomUUID());
      const pages=Array.from({length:input['入力.総ページ数']},(_,i)=>`CAT page ${i+1}:\n`+(i<2?'Long manuscript line for genuine scrolling.\n'.repeat(65):'End.'));
      const store=new PostgresLibraryService();
      try { await store.mutate(existing=>{
        assert.equal(existing.nodes.length,0,'refuse to seed a nonempty database');
        let library=newLibrary();
        for(const [i,kind] of ['series','volume','part','chapter'].entries()) {
          library=createNode(library,{id:ids[i],kind,parentId:i?ids[i-1]:null,now:0,
            content:{title:'CAT pager '+kind,body:kind==='chapter'?pages.join('[[page]]'):'',details:{}}});
          library=publishNode(library,ids[i],1,0);
        }
        return library;
      }); } finally {await store.onModuleDestroy();}
      chapterUrl=process.env.HTTP_BASE_URL+'/series/'+ids[0]+'/stories/'+ids[1]+'/parts/'+ids[2]+'/chapters/'+ids[3];
      browser=await chromium.launch({headless:true});
      try {
        page=await browser.newPage({viewport:{width:390,height:844}});
        const response=await page.goto(chapterUrl); assert.equal(response?.status(),200);
        await nav(0).waitFor(); assert.equal(await bodyPage(),1,'real chapter fixture must hydrate');
      } catch(error) {await browser.close();throw error;}
    },
    async observeState(){return {};},
    async trigger(name){
      try {
        assert.equal(name,'本文ページ往復');
        const top=await counter(0), bottom=await counter(1);
        let nextTop=null,nextBottom=null,nextBody=null,returnVisible=false,prevTop=null,prevBottom=null,prevBody=null;
        const next=control(1,'next');
        if (await next.count()===1 && await next.isEnabled()) {
          await next.click();
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          nextTop=(await counter(0))[0];nextBottom=(await counter(1))[0];nextBody=await bodyPage();
          returnVisible=await visibleReturn();
          const prev=control(0,'previous');
          if(returnVisible && await prev.isEnabled()) {
            await prev.click();
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            prevTop=(await counter(0))[0];prevBottom=(await counter(1))[0];prevBody=await bodyPage();
          }
        }
        const output={'出力.初期上側':top[0],'出力.初期下側':bottom[0],'出力.上側総数':top[1],'出力.下側総数':bottom[1],
          '出力.次移動上側':nextTop,'出力.次移動下側':nextBottom,'出力.次移動本文':nextBody,'出力.上側復帰可視':returnVisible,
          '出力.前移動上側':prevTop,'出力.前移動下側':prevBottom,'出力.前移動本文':prevBody};
        console.log('U11 actual browser page controls:',JSON.stringify(output));return output;
      } finally {await browser.close();}
    }
  };
}
