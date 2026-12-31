import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import 'reflect-metadata';
import pg from 'pg';
import { chromium } from 'playwright';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';
import { createNode, editNode, publishNode, setVisibility } from '@eternalia/contracts';
const require=createRequire(import.meta.url);
const {NestFactory}=require('@nestjs/core');
const {AppModule}=require('../../api/dist/app.module.js');
const {PublicClock}=require('../../api/dist/public-clock.service.js');
const {PostgresLibraryService}=require('../../api/dist/postgres-library.service.js');
const same=(a,b)=>{try{assert.deepEqual(a,b);return true;}catch{return false;}};
const sorted=values=>[...new Set(values)].sort();
const json=async r=>{try{return await r.json();}catch{return null;}};

export async function observeReaderScreenContext(requestKind){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const database=new URL(process.env.DATABASE_URL),base=process.env.HTTP_BASE_URL;
  assert.ok(['127.0.0.1','localhost'].includes(database.hostname)&&base?.startsWith('http://127.0.0.1:'));
  const tag='reader-screen-'+randomUUID(),now=Date.now(),past=now-10000;
  const ids={},title=label=>tag+'-'+label;
  const repo=new PostgresLibraryService();
  try{await repo.mutate(previous=>{
    let library=previous;
    const node=id=>library.nodes.find(n=>n.id===id);
    function add(label,kind,parent,details={},large=false){
      const id=randomUUID();ids[label]=id;
      library=createNode(library,{id,kind,parentId:parent?ids[parent]:null,now:past,content:{title:title(label),body:title(label)+'-BODY'+(large?'x'.repeat(9000):''),details}});
      library=publishNode(library,id,node(id).revision,past);
      return id;
    }
    add('world','series',null);add('volume','volume','world');add('part','part','volume');add('chapter','chapter','part',{},true);
    add('volume2','volume','world');add('part2','part','volume2');add('chapter2','chapter','part2',{},true);
    add('category','category','world');add('tip','tip','category');add('section','tipSection','tip');
    add('category2','category','world');add('related','tip','category2',{},true);
    // A visible related label must remain resolvable without transferring its document.
    library=editNode(library,ids.tip,node(ids.tip).revision,{title:title('tip'),body:title('tip')+'-BODY',details:{relatedTipIds:JSON.stringify([ids.related])}},past);
    library=publishNode(library,ids.tip,node(ids.tip).revision,past);
    const pos=randomUUID();add('language','language','world',{wordClasses:JSON.stringify([{id:pos,name:'noun',description:''}]),usagePeriod:'old era'});
    add('word','word','language',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:pos,definition:'reader-meaning',etymologies:[]}])});add('grammar','grammar','language');
    add('period','periodization','world',{relativeYears:'0'});add('event','event','period',{year:'12'});
    add('hidden-category','category','world');add('hidden-tip','tip','hidden-category',{},true);
    library=setVisibility(library,ids['hidden-category'],node(ids['hidden-category']).revision,false,null,past);
    add('scheduled','chapter','part');library=setVisibility(library,ids.scheduled,node(ids.scheduled).revision,true,now+600000,past);
    add('foreign','series',null);add('foreign-language','language','foreign');
    library=editNode(library,ids.chapter,node(ids.chapter).revision,{title:title('PRIVATE-DRAFT'),body:title('PRIVATE-DRAFT')+'x'.repeat(30000),details:{}},past);
    return library;
  });}finally{await repo.onModuleDestroy();}
  const world=ids.world,route='/series/'+world,story=['world','volume','part','chapter','volume2','part2','chapter2'];
  const api=(view,target)=>'/api/public/series/'+world+'/screen/'+view+'/'+ids[target];
  const routes=[
    ['home','/api/public/items/'+world,route,['world'],['world'],'world'],
    ['stories',api('stories','world'),route+'/stories',story,['volume','volume2'],'volume'],
    ['volume',api('stories','volume'),route+'/stories/'+ids.volume,['world','volume','part','chapter'],['volume','part'],'part'],
    ['part',api('stories','part'),route+'/stories/'+ids.volume+'/parts/'+ids.part,['world','volume','part','chapter'],['part','chapter'],'chapter'],
    ['settings',api('settings','world'),route+'/settings',['world','category','tip','category2','related'],[],'category'],
    ['category',api('settings','category'),route+'/settings/'+ids.category,['world','category','tip','section'],['tip','section'],'tip'],
    ['dictionaries',api('dictionaries','world'),route+'/dictionaries',['world','language','word'],['language'],'language'],
    ['language',api('dictionaries','language'),route+'/dictionaries/'+ids.language,['world','language','word','grammar'],['language'],'word'],
    ['timeline',api('timeline','world'),route+'/timeline',['world','period','event'],['event'],'event'],
    ['chapter',api('detail','chapter'),route+'/stories/'+ids.volume+'/parts/'+ids.part+'/chapters/'+ids.chapter,story,['chapter'],'chapter'],
    ['tip',api('detail','tip'),route+'/settings/'+ids.category+'/'+ids.tip,['world','category','tip','section'],['tip','section'],'tip',['category2','related']],
    ['section',api('detail','section'),route+'/settings/'+ids.category+'/'+ids.tip+'/sections/'+ids.section,['world','category','tip','section'],['section'],'section'],
    ['language-detail',api('detail','language'),route+'/dictionaries/'+ids.language+'/details',['world','language','grammar'],['language'],'language'],
    ['word',api('detail','word'),route+'/dictionaries/'+ids.language+'/words/'+ids.word,['world','language','word'],[],'word'],
    ['grammar',api('detail','grammar'),route+'/dictionaries/'+ids.language+'/grammar/'+ids.grammar,['world','language','grammar'],['grammar'],'grammar'],
    ['period',api('detail','period'),route+'/timeline/periods/'+ids.period,['world','period','event'],['period'],'period'],
    ['event',api('detail','event'),route+'/timeline/periods/'+ids.period+'/events/'+ids.event,['world','period','event'],['event'],'event'],
  ];
  const app=await NestFactory.create(AppModule,{logger:false});app.setGlobalPrefix('api');
  let current=null;const original=pg.Client.prototype.query;
  const collect=result=>{if(current&&result?.rows?.some(r=>Object.hasOwn(r,'id')&&Object.hasOwn(r,'kind')))current.push(...result.rows);};
  pg.Client.prototype.query=function(...args){
    if(typeof args.at(-1)==='function'){const callback=args.pop();args.push((err,result)=>{if(!err)collect(result);return callback(err,result);});return original.apply(this,args);}
    const result=original.apply(this,args);return result&&typeof result.then==='function'?result.then(v=>{collect(v);return v;}):result;
  };
  const records=[];let count=0,docs=true,scope=true,boundary=true,contents=true,noTree=true,fullBytes=0;
  try{
    await app.listen(0,'127.0.0.1');app.get(PublicClock).now=()=>now;
    const origin='http://127.0.0.1:'+app.getHttpServer().address().port;
    if (requestKind) {
      const route = routes.find(([key]) => key === ({章詳細:'chapter',年表:'timeline'})[requestKind]);
      const target = {非公開設定:'hidden-tip', 公開前:'scheduled', 別シリーズ:'foreign-language'}[requestKind];
      const response = await fetch(origin + (route ? route[1] : api('detail',target)));
      const text = await response.text();
      for (const forbidden of ['PRIVATE-DRAFT',title('hidden-tip'),title('scheduled'),title('foreign-language')])
        assert.ok(!text.includes(forbidden));
      const data = JSON.parse(text);
      const nodes = Array.isArray(data) ? data : [data];
      const content = nodes.filter(n => typeof n.content?.body === 'string');
      if (route && response.ok) {
        assert.deepEqual(sorted(nodes.map(n => n.id)), sorted(route[3].map(key => ids[key])));
        assert.deepEqual(sorted(content.map(n => n.id)), sorted(route[4].map(key => ids[key])));
      } else assert.ok(nodes.every(n => !n.content));
      return { '出力.応答':response.status, '出力.本文あり':content.length > 0 };
    }
    const old=await fetch(origin+'/api/public/series/'+world+'/tree');assert.equal(old.status,200);
    const raw=await old.text(),full=JSON.parse(raw),byId=new Map(full.map(n=>[n.id,n]));fullBytes=Buffer.byteLength(raw);
    for(const [name,path,url,labels,bodies,expected,extra=[]] of routes){
      current=[];const r=await fetch(origin+path),text=await r.text(),rows=current;current=null;
      const value=JSON.parse(text),nodes=r.ok?(Array.isArray(value)?value:[value]):[];
      if(r.status===200)count++;
      const idSet=sorted(labels.map(l=>ids[l])),bodySet=sorted(bodies.map(l=>ids[l]));
      const idsOk=same(sorted(nodes.map(n=>n.id)),idSet)&&nodes.length===idSet.length;
      const fieldsOk=idsOk&&same(sorted(nodes.filter(n=>typeof n.content.body==='string').map(n=>n.id)),bodySet)&&nodes.every(n=>{
        const before=byId.get(n.id);if(!before)return false;
        const {content,...meta}=n,{content:prior,...priorMeta}=before;
        if((['category','word'].includes(n.kind)&&'body' in content)||!same(meta,priorMeta)||content.title!==prior.title||('body' in content&&content.body!==prior.body))return false;
        if(path.includes('/screen/detail/')&&n.id===path.split('/').at(-1))return same(content,prior);
        if('pages' in content)return false;
        if(n.kind==='word'&&name==='language'){const senses=JSON.parse(prior.details.meanings??'[]').map(m=>({definition:m.definition,...(m.partOfSpeech?{partOfSpeech:m.partOfSpeech}:{})}));return same(JSON.parse(content.details.meanings??'[]'),senses);}
        if(n.kind==='periodization'&&prior.details.relativeYears!==content.details.relativeYears)return false;
        if(n.kind==='event'&&prior.details.year!==content.details.year)return false;
        if(n.kind==='language'&&'body' in content&&prior.details.usagePeriod!==content.details.usagePeriod)return false;
        return Object.keys(content.details).every(k=>['tags','usagePeriod','characters','meanings','relativeYears','year','timelineBaseId','timelineBaseTitle','timelineBaseYear'].includes(k)&&content.details[k]===prior.details[k]);
      });
      const rowIds=sorted(rows.map(n=>n.id));const rowBodies=sorted(rows.filter(n=>typeof n.snapshot?.body==='string').map(n=>n.id));
      const sqlOk=same(rowIds,sorted([...labels,...extra].map(l=>ids[l])))&&same(rowBodies,bodySet)&&rows.every(n=>!('draft_content' in n)&&!('draft_revision' in n));
      docs&&=fieldsOk;scope&&=sqlOk;boundary&&=!text.includes('PRIVATE-DRAFT')&&!text.includes(title('hidden-tip'))&&!text.includes(title('scheduled'))&&!text.includes(title('foreign-language'));
      records.push({name,status:r.status,idsOk,fieldsOk,sqlOk,rows:rows.length,bytes:Buffer.byteLength(text),sqlBytes:Buffer.byteLength(JSON.stringify(rows))});
    }
    for(const path of [api('detail','hidden-tip'),api('detail','scheduled'),api('detail','foreign-language'),api('stories','category'),api('timeline','period'),api('detail','world'),'/api/public/series/'+world+'/screen/detail/'+randomUUID()]){
      const r=await fetch(origin+path);boundary&&=r.status===404;
    }
  }finally{current=null;pg.Client.prototype.query=original;await app.close();}
  const browser=await chromium.launch({headless:true});
  try{
    const context=await browser.newContext();
    try{for(const [name,path,url,labels,bodies,expected] of routes){
      const page=await context.newPage();try{
        await page.goto(base+url);await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        const marker=title(expected);await page.waitForFunction(v=>document.querySelector('main')?.innerText.includes(v),marker);
        const observed=[];const listener=r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/public/'))observed.push(u.pathname);};page.on('request',listener);
        // Direct event links render the timeline and its event document from a single projection.
        const screenPath=name==='event'?api('timeline','world'):path;
        const responded=page.waitForResponse(r=>{const p=new URL(r.url()).pathname;return p===screenPath||p==='/api/public/series/'+world+'/tree';});
        await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
        await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});
        await responded;await page.waitForFunction(v=>document.querySelector('main')?.innerText.includes(v),marker);
        contents&&=(await page.locator('main').innerText()).includes(marker);
        if(name==='event')await page.locator('main .timeline-modal:modal').getByText(marker,{exact:true}).waitFor();
        noTree&&=observed.includes(screenPath)&&!observed.includes('/api/public/series/'+world+'/tree');
        if(name==='chapter')contents&&=(await page.locator('.chapter-next').innerText()).includes(title('chapter2'));
        if(name==='category'){await page.locator('main').getByRole('searchbox').fill(title('section')+'-BODY');contents&&=(await page.locator('main').innerText()).includes(title('tip'));}
        if(name==='word')contents&&=(await page.locator('main').innerText()).includes('reader-meaning');
        records.find(r=>r.name===name).browserPaths=observed;
      }finally{await page.close();}
    }}finally{await context.close();}
  }finally{await browser.close();}
  const result={'出力.画面取得件数':count,'出力.対象文書とメタデータ':docs,'出力.実SQL取得範囲':scope,'出力.公開境界':boundary,'出力.画面内容維持':contents,'出力.全件取得除去':noTree,...await observeTimelineOverview()};
  console.log('reader screen observed '+JSON.stringify(result));console.log('reader screen evidence '+JSON.stringify({fullBytes,records}));return result;
}

async function observeTimelineOverview(){
  const {base,browser,anon,create,get,publish,request,ready}=await openFixture();
  const prefix='timeline-overview-'+randomUUID().slice(0,8);
  const full=prefix+' ｜古王国《こおうこく》 '+ '🍀'.repeat(200)+' LONG-TAIL',short=prefix+'-short',undated=prefix+'-undated';
  try{
    const s=await create('series',null,prefix,prefix+'-not-needed-series-body');
    const a=await create('periodization',s,prefix+'-era-a',prefix+'-not-needed-period-body',{relativeYears:'0'});
    const b=await create('periodization',s,prefix+'-era-b','',{relativeYears:'10'});
    const u=await create('periodization',s,prefix+'-unknown-era','',{relativeYears:'0'});
    const h=await create('periodization',s,prefix+'-hidden-era','',{relativeYears:'0'});
    const x=await create('event',a,prefix+'-event-a',full,{year:'0'});
    const empty=await create('event',a,prefix+'-empty','',{year:'0'});
    const y=await create('event',b,prefix+'-event-b',short,{year:'-10'});
    const z=await create('event',u,prefix+'-event-u',undated,{});
    const hidden=await create('event',h,prefix+'-hidden',prefix+'-HIDDEN-OVERVIEW',{year:'0'});
    const draftOnly=await create('event',a,prefix+'-draft-only',prefix+'-DRAFT-ONLY',{year:'0'});
    for(const id of [s,a,b,u,h,x,empty,y,z,hidden])await publish(id);
    await request('POST','/api/admin/nodes/'+h+'/visibility',{expectedRevision:(await get(h)).revision,isPublic:false,publicSince:null});
    await request('PATCH','/api/admin/nodes/'+x,{expectedRevision:(await get(x)).revision,content:{title:prefix+'-DRAFT-RENAMED',body:prefix+'-DRAFT-OVERVIEW',details:{year:'100'}}});
    const response=await anon.request.get(base+'/api/public/series/'+s+'/screen/timeline/'+s);assert.equal(response.status(),200);
    const nodes=await response.json(),byId=new Map(nodes.map(n=>[n.id,n]));
    const eventIds=[x,empty,y,z],expectIds=[s,a,b,u,...eventIds];
    const projection=same(sorted(nodes.map(n=>n.id)),sorted(expectIds))&&same(sorted(nodes.filter(n=>typeof n.content.body==='string').map(n=>n.id)),sorted(eventIds))&&
      [[x,full,'0'],[empty,'','0'],[y,short,'-10'],[z,undated,undefined]].every(([id,body,year])=>byId.get(id)?.content.body===body&&byId.get(id)?.content.details.year===year);
    const detail=await anon.request.get(base+'/api/public/items/'+x);assert.equal(detail.status(),200);
    const fullDetail=(await detail.json()).content;
    const page=await anon.newPage(),url=base+'/series/'+s+'/timeline';
    await page.goto(url);await ready(page);
    const main=page.locator('main'),table=main.locator('.timeline-comparison'),unplaced=main.locator('.timeline-unplaced');
    const link=id=>main.locator('a[href$="/events/'+id+'"]');
    await link(x).waitFor();await link(z).waitFor();
    const summary=id=>main.locator('.event-list li').filter({has:page.locator('a[href$="/events/'+id+'"]')}).locator('.event-overview');
    const text=async id=>await summary(id).count()===1?await summary(id).textContent():null;
    const checks=[];
    for(const width of [320,1280]){
      await page.setViewportSize({width,height:844});
      const long=await text(x),shortText=await text(y),unknownText=await text(z);
      const dimensions=await main.locator('.timeline-scroll').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth,page:document.documentElement.scrollWidth,viewport:innerWidth}));
      const brief=typeof long==='string'&&long.startsWith(prefix+' 古王国 ')&&long.endsWith('…')&&!long.includes('《')&&!long.includes('LONG-TAIL')&&[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(long)].length<=151&&shortText===short&&unknownText===undated&&await summary(empty).count()===0;
      const lineLimit=await summary(x).count()===1&&await summary(x).evaluate(el=>getComputedStyle(el).webkitLineClamp==='3');
      const row=table.getByRole('row').filter({has:page.getByRole('rowheader',{name:'0',exact:true})});
      const yearOk=await row.count()===1&&same(await row.locator('td .event-year').allTextContents(),['0','-10','0'])&&
        await row.locator('a[href$="/events/'+x+'"]').count()===1&&await row.locator('a[href$="/events/'+empty+'"]').count()===1&&await row.locator('a[href$="/events/'+y+'"]').count()===1&&
        await unplaced.locator('a[href$="/events/'+z+'"]').count()===1;
      checks.push({width,brief,lineLimit,yearOk,layout:dimensions.page<=dimensions.viewport+1&&(width!==320||dimensions.scroll>dimensions.client),long,shortText,unknownText});
    }
    const choice=main.locator('.period-filter input[value="'+b+'"]');
    await choice.uncheck();await link(y).waitFor({state:'detached'});
    const selected=await link(x).count()===1&&await link(z).count()===1;
    await choice.check();await link(y).waitFor();
    const screen=await main.innerText(),raw=JSON.stringify(nodes);
    const privacy=[prefix+'-DRAFT-RENAMED',prefix+'-DRAFT-OVERVIEW',prefix+'-DRAFT-ONLY',prefix+'-HIDDEN-OVERVIEW',prefix+'-hidden-era',prefix+'-not-needed-series-body',prefix+'-not-needed-period-body'].every(v=>!raw.includes(v)&&!screen.includes(v))&&
      !byId.has(hidden)&&!byId.has(draftOnly)&&!byId.has(h)&&fullDetail.title===prefix+'-event-a'&&fullDetail.body===full&&fullDetail.details.year==='0';
    console.log('timeline overview evidence '+JSON.stringify({projection,checks,selected,privacy,apiIds:nodes.length,bodyIds:nodes.filter(n=>typeof n.content.body==='string').length}));
    return {'出力.年表公開概要':projection,'出力.年表短文表示':checks.every(v=>v.brief&&v.lineLimit),'出力.年表比較維持':selected&&checks.every(v=>v.yearOk&&v.layout),'出力.年表公開境界':privacy};
  }finally{await browser.close();}
}
