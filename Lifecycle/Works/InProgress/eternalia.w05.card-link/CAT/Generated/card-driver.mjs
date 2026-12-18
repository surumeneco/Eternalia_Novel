import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { PostgresLibraryService } = require(resolve(process.cwd(), 'apps/api/dist/postgres-library.service.js'));
const { createNode, publishNode, newLibrary } = require('@eternalia/contracts');

export function createDriver() {
  let browser, page, listUrl, detailUrl;
  const title = 'CAT card setting', summary = 'CAT card summary';
  return {
    async prepare() {
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
      assert.notEqual(process.env.NODE_ENV,'production');
      const db = new URL(process.env.DATABASE_URL);
      assert.equal(db.hostname,'127.0.0.1'); assert.equal(db.pathname,'/eternalia_locale');
      assert.match(process.env.HTTP_BASE_URL??'',/^http:\/\/127\.0\.0\.1:\d+$/);
      const ids=Array.from({length:3},()=>randomUUID());
      const store=new PostgresLibraryService();
      try { await store.mutate(existing=>{
        assert.equal(existing.nodes.length,0,'refuse to seed nonempty database');
        let library=newLibrary();
        for (const [i,kind] of ['series','category','tip'].entries()) {
          library=createNode(library,{id:ids[i],kind,parentId:i?ids[i-1]:null,now:0,
            content:{title:i===2?title:'CAT card '+kind,body:i===2?summary:'',details:{}}});
          library=publishNode(library,ids[i],1,0);
        }
        return library;
      }); } finally { await store.onModuleDestroy(); }
      listUrl=process.env.HTTP_BASE_URL+'/series/'+ids[0]+'/settings/'+ids[1];
      detailUrl=listUrl+'/'+ids[2];
      browser=await chromium.launch({headless:true});
      try {
        page=await browser.newPage({viewport:{width:390,height:844}});
        const response=await page.goto(listUrl); assert.equal(response?.status(),200);
        await page.locator('main .domain-list').getByText(summary,{exact:true}).waitFor();
      } catch(error) { await browser.close();throw error; }
    },
    async observeState(){return {};},
    async trigger(name,input){
      try {
        assert.equal(name,'カード選択');
        const item=page.locator('main .domain-list li').filter({hasText:summary});
        assert.equal(await item.count(),1);
        const anchor=item.getByRole('link',{name:title,exact:true});
        const single=await item.evaluate((el,{title,summary})=>{
          const links=el.querySelectorAll('a[href]');
          return links.length===1 && links[0].textContent.includes(title) && links[0].textContent.includes(summary) &&
            !links[0].querySelector('a,button,input,select,textarea,[tabindex]');
        },{title,summary});
        const pos=input['入力.操作位置'];
        const destination=page.waitForURL(detailUrl,{timeout:3000}).then(()=>true).catch(()=>false);
        if(pos==='概要') await item.getByText(summary,{exact:true}).click();
        else if(pos==='名称') await anchor.click();
        else if(pos==='余白') await item.click({position:{x:8,y:8}});
        else assert.fail('unknown card position');
        await destination;
        const result=page.url()===detailUrl?'選択対象':page.url()===listUrl?'移動なし':'他対象';
        const output={'出力.遷移結果':result,'出力.単一操作面':single};
        console.log('A-RD03 actual browser card:',JSON.stringify(output));return output;
      } finally {await browser.close();}
    }
  };
}
