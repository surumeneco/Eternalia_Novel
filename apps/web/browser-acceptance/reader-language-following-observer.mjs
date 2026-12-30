import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import 'reflect-metadata';
import { chromium } from 'playwright';
import { createNode, editNode, publishNode } from '@eternalia/contracts';
const require=createRequire(import.meta.url);
const {PostgresLibraryService}=require('../../api/dist/postgres-library.service.js');
const equal=(a,b)=>{try{assert.deepEqual(a,b);return true;}catch{return false;}};

export async function observeReaderLanguageFollowing(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL,db=new URL(process.env.DATABASE_URL);
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  assert.ok(['127.0.0.1','localhost'].includes(db.hostname));
  const prefix='language-following-'+randomUUID(),now=Date.now()-10000;
  const chars=Array.from({length:120},(_,i)=>({id:randomUUID(),glyph:String.fromCodePoint(0x4e00+i),pronunciation:'sound-'+i,canStart:i%2===0,canEnd:i%3===0,nextIds:[]}));
  for(const c of chars)c.nextIds=chars.map(x=>x.id).reverse();
  chars[1].nextIds=[];
  chars[119].nextIds=[chars[1].id,chars[119].id,chars[0].id];
  const classes=['noun','verb'].map(name=>({id:randomUUID(),name,description:name+'-description'}));
  const ids={};
  const repo=new PostgresLibraryService();
  try{await repo.mutate(previous=>{
    let library=previous; const node=id=>library.nodes.find(n=>n.id===id);
    const add=(label,kind,parent,details={},publish=true)=>{
      const id=randomUUID();ids[label]=id;
      library=createNode(library,{id,kind,parentId:parent?ids[parent]:null,now,content:{title:prefix+'-'+label,body:prefix+'-body-'+label,details}});
      if(publish)library=publishNode(library,id,node(id).revision,now);
      return id;
    };
    add('series','series',null);add('language','language','series',{characters:JSON.stringify(chars),wordClasses:JSON.stringify(classes),usagePeriod:'public-era'});
    add('grammar','grammar','language');add('private-grammar','grammar','language',{},false);
    add('empty','language','series',{characters:'[]',wordClasses:'[]'});
    const draft=structuredClone(chars);draft[0].pronunciation='PRIVATE-DRAFT-'+prefix;
    library=editNode(library,ids.language,node(ids.language).revision,{title:prefix+'-language',body:prefix+'-body-language',details:{characters:JSON.stringify(draft),wordClasses:JSON.stringify(classes),usagePeriod:'private-era'}},now);
    return library;
  });}finally{await repo.onModuleDestroy();}
  const path='/series/'+ids.series+'/dictionaries/'+ids.language+'/details';
  const itemUrl=base+'/api/public/items/'+ids.language;
  const before=await (await fetch(itemUrl)).json();
  assert.deepEqual(JSON.parse(before.content.details.characters),chars);
  const browser=await chromium.launch({headless:true});
  const records=[];
  try{
    for(const width of [1280,320]){
      const ctx=await browser.newContext({locale:'ja-JP',viewport:{width,height:844},reducedMotion:'reduce'});
      try{
        const page=await ctx.newPage();page.setDefaultTimeout(30000);
        const writes=[];page.on('request',r=>{if(!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+r.url());});
        const response=await page.goto(base+path);assert.equal(response.status(),200);
        await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        const table=page.locator('.language-table'),rows=table.locator('tbody > tr:not(.language-following-row)');
        await rows.nth(119).waitFor();assert.equal(await rows.count(),120);
        const values=await rows.evaluateAll(es=>es.map(e=>Array.from(e.cells,c=>c.textContent.trim())));
        const compare=values.every((r,i)=>r[0].endsWith(chars[i].glyph)&&r[2]===chars[i].pronunciation&&r[3]===(chars[i].canStart?'可':'不可')&&r[4]===(chars[i].canEnd?'可':'不可'));
        const classValues=await page.locator('.language-classes > div').evaluateAll(es=>es.map(e=>[e.querySelector('dt').textContent.trim(),e.querySelector('dd').textContent.trim()]));
        const classesKept=equal(classValues,classes.map(c=>[c.name,c.description]));
        const content=await page.locator('main').innerText();
        const publication=content.includes('public-era')&&content.includes(prefix+'-grammar')&&!content.includes(prefix+'-private-grammar')&&!content.includes('PRIVATE-DRAFT-')&&!content.includes('private-era');
        const controls=table.locator('button[aria-expanded]'),panel=table.locator('.reader-following-panel');
        const controlsCount=await controls.count();
        const initialPanels=await panel.count();
        let repeated=controlsCount===120&&initialPanels===0&&values.every((r,i)=>r[1].length<35);
        let selection=false,layout=false,selectedCounts=[];
        if(controlsCount===120){
          const positions=new Map(chars.map((c,i)=>[c.id,i+1]));
          async function select(i){
            const control=controls.nth(i);
            assert.ok(await control.evaluate(el=>{
              const rect=el.getBoundingClientRect(),view=el.closest('.language-table-wrap').getBoundingClientRect();
              return rect.left>=view.left-1 && rect.right<=view.right+1 && rect.height>=44;
            }));
            await control.click();await panel.waitFor();
            const targets=await panel.locator('.reader-following-target').allTextContents();
            const expected=chars[i].nextIds.map(id=>positions.get(id)+' '+chars[positions.get(id)-1].glyph);
            selectedCounts.push(targets.length);
            const identity=(await panel.locator('.reader-following-label').innerText()).includes((i+1)+' '+chars[i].glyph);
            const exact=equal(targets.map(t=>t.trim()),expected)&&identity&&await table.locator('button[aria-expanded="true"]').count()===1&&await panel.count()===1;
            const narrow=await panel.evaluate(el=>{const box=el.closest('.language-table-wrap'),a=el.getBoundingClientRect(),b=box.getBoundingClientRect();return document.documentElement.scrollWidth<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1&&a.left>=b.left-1&&a.right<=b.right+1;});
            return {exact,narrow};
          }
          const first=await select(0),last=await select(119),empty=await select(1);
          await controls.nth(1).click();await panel.waitFor({state:'detached'});
          const closed=await table.locator('button[aria-expanded="true"]').count()===0;
          selection=first.exact&&last.exact&&empty.exact&&closed&&values.every((r,i)=>r[0]===(i+1)+' '+chars[i].glyph);
          layout=first.narrow&&last.narrow&&empty.narrow;
          repeated=repeated&&Math.max(...selectedCounts)===120;
        }
        const emptyResp=await page.goto(base+'/series/'+ids.series+'/dictionaries/'+ids.empty+'/details');assert.equal(emptyResp.status(),200);
        await page.getByRole('heading',{name:prefix+'-empty',exact:true}).waitFor();
        const emptyKept=await page.locator('.language-table').count()===0&&await page.locator('.reader-following-panel').count()===0;
        records.push({width,controlsCount,initialPanels,selectedCounts,compare,classesKept,publication,repeated,selection,layout,emptyKept,writes});
      }finally{await ctx.close();}
    }
    const after=await (await fetch(itemUrl)).json();
    const result={'出力.比較情報保持':records.every(r=>r.compare&&r.classesKept&&r.emptyKept),'出力.反復抑制':records.every(r=>r.repeated),'出力.選択関係一致':records.every(r=>r.selection),'出力.公開境界保持':records.every(r=>r.publication&&!r.writes.length)&&equal(before,after),'出力.狭幅操作':records.every(r=>r.layout)};
    console.log('reader language following evidence',JSON.stringify(records));
    console.log('reader language following observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
