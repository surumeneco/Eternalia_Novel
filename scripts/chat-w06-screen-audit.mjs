import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {chromium} from 'playwright';
const require=createRequire(import.meta.url);
assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
assert.notEqual(process.env.NODE_ENV,'production');
const base=process.env.HTTP_BASE_URL;assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const out=process.env.AUDIT_OUTPUT;
await mkdir(out,{recursive:true});
const s='/series/'+f.seriesA,a='/admin/series/'+f.seriesA;
const v=s+'/stories/'+f.volume,p=v+'/parts/'+f.part,c=s+'/settings/'+f.category,t=c+'/'+f.tip,l=s+'/dictionaries/'+f.language,period=s+'/timeline/periods/'+f.period;
const publicRoutes=[
 ['home','/'],['series-list','/series'],['series',s],['stories',s+'/stories'],['volume',v],['part',p],['chapter',p+'/chapters/'+f.chapter],
 ['settings',s+'/settings'],['category',c],['tip',t],['section',t+'/sections/'+f.section],
 ['dictionaries',s+'/dictionaries'],['language',l],['language-details',l+'/details'],['word',l+'/words/'+f.word],['grammar',l+'/grammar/'+f.grammar],
 ['timeline',s+'/timeline'],['period',period],['event',period+'/events/'+f.event],['search','/search?series='+f.seriesA],['login','/login'],
 ['private',s+'/settings/'+f.hiddenCategory+'/'+f.hiddenTip],['not-found','/series/00000000-0000-4000-8000-000000000000']
];
const groups=[
 ['volume','stories/volumes',f.volume,f.seriesA],['part','stories/parts',f.part,f.volume],['chapter','stories/chapters',f.chapter,f.part],
 ['category','settings/categories',f.category,f.seriesA],['tip','settings/tips',f.tip,f.category],
 ['language','dictionaries/languages',f.language,f.seriesA],['word','dictionaries/words',f.word,f.language],['grammar','dictionaries/grammar',f.grammar,f.language],
 ['periodization','timeline/periods',f.period,f.seriesA],['event','timeline/events',f.event,f.period]
];
const authorRoutes=[['admin','/admin'],['admin-series',a],['admin-series-edit',a+'/edit'],['admin-publication',a+'/publication'],['admin-tags',a+'/masters/tags'],['admin-memos',a+'/memos'],['chapter-preview',a+'/stories/chapters/'+f.chapter+'/preview']];
for(const [kind,group,id,parent] of groups){authorRoutes.push(['grid-'+kind,a+'/'+(kind==='language'?'dictionaries':group)],['edit-'+kind,a+'/'+group+'/'+id+'/edit'],['create-'+kind,a+'/create/'+kind+'/'+parent]);}
authorRoutes.push(['edit-tipSection',a+'/settings/tips/'+f.tip+'/edit?section='+f.section]);
const browser=await chromium.launch({headless:true});
const rows=[];
const axePath=process.env.AXE_JS;
async function scan(page,name,role,locale,width,state='normal'){
 const entry={name,role,locale,width,state,path:new URL(page.url()).pathname};
 try{
  await page.addScriptTag({path:axePath});
  const result=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
  const dom=await page.evaluate(()=>({headings:[...document.querySelectorAll('main h1')].map(x=>x.textContent),width:innerWidth,scrollWidth:document.documentElement.scrollWidth,lang:document.documentElement.lang,title:document.title,alerts:[...document.querySelectorAll('main [role=alert]')].map(x=>x.innerText),main:document.querySelectorAll('main').length}));
  Object.assign(entry,{engine:result.testEngine,dom,violations:result.violations.map(x=>({id:x.id,impact:x.impact,tags:x.tags,nodes:x.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary,html:n.html}))})),incomplete:result.incomplete.map(x=>({id:x.id,nodes:x.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))})),passes:result.passes.length});
 }catch(e){entry.scanError=String(e);}
 rows.push(entry);
 console.log(JSON.stringify({name,role,locale,width,state,violationIds:entry.violations?.map(v=>v.id),incomplete:entry.incomplete?.length,scanError:entry.scanError,overflow:entry.dom?.scrollWidth>width+2,headings:entry.dom?.headings,alerts:entry.dom?.alerts}));
 await writeFile(out+'/scan-results.json',JSON.stringify(rows,null,2));
}
try{
 for(const [locale,width] of [['ja',320],['en',1280]]){
  for(const [role,routes] of [['anonymous',publicRoutes],['author',authorRoutes]]){
   const context=await browser.newContext({locale:locale==='ja'?'ja-JP':'en-US',viewport:{width,height:844}});
   await context.addCookies([{name:'eternalia-ui-language',value:locale,url:base},...(role==='author'?[{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]:[])]);
   const page=await context.newPage();page.setDefaultTimeout(12000);
   for(const [name,path] of routes){
    try{
     const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.ok(response);
     await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
     await page.locator('main h1').first().waitFor();
     await page.waitForFunction(()=>!document.querySelector('main [aria-busy=true]'));
     await scan(page,name,role,locale,width);
     if(name==='home'){
      if(width===320){
       for(const button of ['.nav-toggle','.aside-toggle']){
        await page.locator(button).click();
        await scan(page,name,role,locale,width,button);
        await page.keyboard.press('Escape');
       }
      }
      if(width===320)await page.locator('.nav-toggle').click();
      await page.locator('.locale-switch').click();
      await scan(page,name,role,locale,width,'locale-menu');
      await page.keyboard.press('Escape');
     }
    }catch(e){rows.push({name,role,locale,width,path,scanError:String(e)});await writeFile(out+'/scan-results.json',JSON.stringify(rows,null,2));}
   }
   await context.close();
  }
 }
}finally{await browser.close();}
const totals={attempted:rows.length,scanned:rows.filter(x=>!x.scanError).length,scanErrors:rows.filter(x=>x.scanError).length,withViolations:rows.filter(x=>x.violations?.length).length,withIncomplete:rows.filter(x=>x.incomplete?.length).length,overflow:rows.filter(x=>x.dom?.scrollWidth>x.width+2).length,titleMismatches:rows.filter(x=>x.dom&&x.dom.title!==(x.dom.headings[0]?.trim()==='Eternalia'?'Eternalia':x.dom.headings[0]?.trim()+' — Eternalia')).length,rules:{}};
for(const row of rows)for(const v of row.violations??[]){const r=totals.rules[v.id]??={screens:0,nodes:0,impact:v.impact};r.screens++;r.nodes+=v.nodes.length;}
await writeFile(out+'/summary.json',JSON.stringify(totals,null,2));console.log('audit summary '+JSON.stringify(totals));
assert.equal(totals.scanErrors,0,'scan errors are distinct from accessibility violations');
assert.equal(totals.titleMismatches,0,'document title must identify the current heading');
assert.equal(totals.rules['document-title']?.screens??0,0,'document-title violation');
