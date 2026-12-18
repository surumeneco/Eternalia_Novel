import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
const require=createRequire(import.meta.url);
require('reflect-metadata');
const { PostgresLibraryService }=require(resolve(process.cwd(),'apps/api/dist/postgres-library.service.js'));
const { createNode,publishNode,newLibrary }=require('@eternalia/contracts');
export function createDriver(){
  let browser,page,scenarios;
  return {
    async prepare(){
      assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
      const db=new URL(process.env.DATABASE_URL);assert.equal(db.hostname,'127.0.0.1');assert.equal(db.pathname,'/eternalia_locale');
      assert.match(process.env.HTTP_BASE_URL??'',/^http:\/\/127\.0\.0\.1:\d+$/);
      const store=new PostgresLibraryService();
      try {
        const snapshot = await store.read();
        // Reuse only this exact disposable fixture on subsequent vectors. Never
        // replace or add to an existing library.
        if (!snapshot.nodes.length) await store.mutate(existing=>{
        assert.equal(existing.nodes.length,0,'refuse to seed nonempty database');let library=newLibrary();
        const add=(kind,parentId,title,published=true)=>{const id=randomUUID();library=createNode(library,{id,kind,parentId,now:0,content:{title,body:'CAT chapter text',details:{}}});if(published)library=publishNode(library,id,1,0);return id;};
        const s=add('series',null,'CAT series'),v=add('volume',s,'CAT volume'),p=add('part',v,'CAT part');
        const a=add('chapter',p,'短い章'),hidden=add('chapter',p,'Hidden chapter',false),b=add('chapter',p,'Chapter with an exceptionally long title that wraps without horizontal overflow'),c=add('chapter',p,'Third chapter');
        const s2=add('series',null,'CAT single series'),v2=add('volume',s2,'CAT single volume'),p2=add('part',v2,'CAT single part'),one=add('chapter',p2,'Single chapter');
        return library;
        });
        const {nodes} = snapshot.nodes.length ? snapshot : await store.read();
        assert.equal(nodes.length,11);
        const id = (kind,title,parentId) => {
          const matches = nodes.filter(n => n.kind === kind && n.draft.title === title && n.parentId === parentId);
          assert.equal(matches.length,1,'unexpected fixture for '+title);
          return matches[0].id;
        };
        const s=id('series','CAT series',null), v=id('volume','CAT volume',s), p=id('part','CAT part',v);
        const s2=id('series','CAT single series',null), v2=id('volume','CAT single volume',s2), p2=id('part','CAT single part',v2);
        const a=id('chapter','短い章',p), b=id('chapter','Chapter with an exceptionally long title that wraps without horizontal overflow',p);
        const c=id('chapter','Third chapter',p), one=id('chapter','Single chapter',p2);
        const hidden=id('chapter','Hidden chapter',p);
        assert.ok(!nodes.find(n => n.id === hidden).published);
        const toc=`/series/${s}/stories/${v}/parts/${p}`,toc2=`/series/${s2}/stories/${v2}/parts/${p2}`;
        const paths=[a,b,c].map(id=>toc+'/chapters/'+id);
        scenarios=[{path:paths[0],prev:null,toc,next:paths[1]},{path:paths[1],prev:paths[0],toc,next:paths[2]},{path:paths[2],prev:paths[1],toc,next:null},{path:toc2+'/chapters/'+one,prev:null,toc:toc2,next:null}];
      } finally { await store.onModuleDestroy(); }
      browser=await chromium.launch({headless:true});
    },
    async observeState(){return {};},
    async trigger(name,input){
      try{
        assert.equal(name,'章末表示');const width=input['入力.表示幅']==='狭幅'?390:1280;
        page=await browser.newPage({viewport:{width,height:844}});
        const rows=[];
        for(const scenario of scenarios){
          const response=await page.goto(process.env.HTTP_BASE_URL+scenario.path);assert.equal(response?.status(),200);
          const nav=page.locator('main .chapter-navigation');await nav.waitFor();
          rows.push(await nav.evaluate((el,expected)=>{const parent=el.getBoundingClientRect();const links=[...el.querySelectorAll('a[href]')];const result={links:links.map(a=>a.getAttribute('href')),width:parent.width};for(const key of ['prev','toc','next']){const a=links.find(a=>a.getAttribute('href')===expected[key]);if(a){const r=a.getBoundingClientRect();result[key]=[r.x-parent.x,r.width];}else result[key]=null;}return result;},scenario));
        }
        const same=(a,b)=>!!a&&!!b&&a.every((n,i)=>Math.abs(n-b[i])<=1);
        const mid=rows[1],center=mid.width/2;
        const output={'出力.境界リンク適正':rows.every((row,i)=>JSON.stringify(row.links)===JSON.stringify(['prev','toc','next'].map(k=>scenarios[i][k]).filter(Boolean))),
          '出力.前位置固定':same(mid.prev,rows[2].prev)&&mid.prev[0]+mid.prev[1]/2<center,
          '出力.目次位置固定':rows.every(row=>same(row.toc,mid.toc))&&Math.abs(mid.toc[0]+mid.toc[1]/2-center)<=1,
          '出力.次位置固定':same(mid.next,rows[0].next)&&mid.next[0]+mid.next[1]/2>center};
        for (const [aspect,ok] of Object.entries(output)) assert.ok(ok, aspect);
        const index = ['先頭','中間','末尾','単独'].indexOf(input['入力.章']);
        const {prev,toc,next} = rows[index];
        return {'出力.前章':!!prev, '出力.目次':!!toc, '出力.次章':!!next};
      }finally{await browser.close();}
    }
  };
}
