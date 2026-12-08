import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import 'reflect-metadata';
import pg from 'pg';
import { chromium } from 'playwright';
import { createNode, editNode, publishNode, setVisibility } from '@eternalia/contracts';
const require=createRequire(import.meta.url);
const {NestFactory}=require('@nestjs/core');
const {AppModule}=require('../../api/dist/app.module.js');
const {PublicClock}=require('../../api/dist/public-clock.service.js');
const {PostgresLibraryService}=require('../../api/dist/postgres-library.service.js');
const same=(a,b)=>{try{assert.deepEqual(a,b);return true;}catch{return false;}};
const sorted=values=>[...new Set(values)].sort();
const json=async r=>{try{return await r.json();}catch{return null;}};

export async function observeReaderScreenContext(){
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
    add('category','category','world');add('tip','tip','category',{tags:JSON.stringify(['tag'])});add('section','tipSection','tip');
    add('category2','category','world');add('related','tip','category2',{},true);
    // A visible related label must remain resolvable without transferring its document.
    library=editNode(library,ids.tip,node(ids.tip).revision,{title:title('tip'),body:title('tip')+'-BODY',details:{relatedTipIds:JSON.stringify([ids.related])}},past);
    library=publishNode(library,ids.tip,node(ids.tip).revision,past);
    const pos=randomUUID();add('language','language','world',{wordClasses:JSON.stringify([{id:pos,name:'noun',description:''}]),usagePeriod:'old era'});
    add('word','word','language',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:pos,definition:'reader-meaning',etymologies:[]}])});add('grammar','grammar','language');
    add('period','periodization','world',{relativeYears:'-9'});add('event','event','period',{year:'12'});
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
    ['settings',api('settings','world'),route+'/settings',['world','category','tip','category2','related'],['category','category2'],'category'],
    ['category',api('settings','category'),route+'/settings/'+ids.category,['world','category','tip','section'],['category','tip','section'],'tip'],
    ['dictionaries',api('dictionaries','world'),route+'/dictionaries',['world','language','word'],['language'],'language'],
    ['language',api('dictionaries','language'),route+'/dictionaries/'+ids.language,['world','language','word','grammar'],['language','word'],'word'],
    ['timeline',api('timeline','world'),route+'/timeline',['world','period','event'],[],'event'],
    ['chapter',api('detail','chapter'),route+'/stories/'+ids.volume+'/parts/'+ids.part+'/chapters/'+ids.chapter,story,['chapter'],'chapter'],
    ['tip',api('detail','tip'),route+'/settings/'+ids.category+'/'+ids.tip,['world','category','tip','section'],['tip','section'],'tip',['category2','related']],
    ['section',api('detail','section'),route+'/settings/'+ids.category+'/'+ids.tip+'/sections/'+ids.section,['world','category','tip','section'],['section'],'section'],
    ['language-detail',api('detail','language'),route+'/dictionaries/'+ids.language+'/details',['world','language','grammar'],['language'],'language'],
    ['word',api('detail','word'),route+'/dictionaries/'+ids.language+'/words/'+ids.word,['world','language','word'],['word'],'word'],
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
        if(!same(meta,priorMeta)||content.title!==prior.title||('body' in content&&content.body!==prior.body))return false;
        if(path.includes('/screen/detail/')&&n.id===path.split('/').at(-1))return same(content,prior);
        if('pages' in content)return false;
        if(n.kind==='word'&&'body' in content){const senses=JSON.parse(prior.details.meanings??'[]').map(m=>({definition:m.definition,...(m.partOfSpeech?{partOfSpeech:m.partOfSpeech}:{})}));return same(JSON.parse(content.details.meanings??'[]'),senses);}
        if(n.kind==='periodization'&&prior.details.relativeYears!==content.details.relativeYears)return false;
        if(n.kind==='event'&&prior.details.year!==content.details.year)return false;
        if(n.kind==='language'&&'body' in content&&prior.details.usagePeriod!==content.details.usagePeriod)return false;
        return Object.keys(content.details).every(k=>['tags','usagePeriod','characters','meanings','relativeYears','year'].includes(k)&&content.details[k]===prior.details[k]);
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
        const responded=page.waitForResponse(r=>{const p=new URL(r.url()).pathname;return p===path||p==='/api/public/series/'+world+'/tree';});
        await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
        await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});
        await responded;await page.waitForFunction(v=>document.querySelector('main')?.innerText.includes(v),marker);
        contents&&=(await page.locator('main').innerText()).includes(marker);
        noTree&&=observed.includes(path)&&!observed.includes('/api/public/series/'+world+'/tree');
        if(name==='chapter')contents&&=(await page.locator('.chapter-next').innerText()).includes(title('chapter2'));
        if(name==='category'){await page.locator('main').getByRole('searchbox').fill(title('section')+'-BODY');contents&&=(await page.locator('main').innerText()).includes(title('tip'));}
        if(name==='word')contents&&=(await page.locator('main').innerText()).includes('reader-meaning');
        records.find(r=>r.name===name).browserPaths=observed;
      }finally{await page.close();}
    }}finally{await context.close();}
  }finally{await browser.close();}
  const result={'出力.画面取得件数':count,'出力.対象文書とメタデータ':docs,'出力.実SQL取得範囲':scope,'出力.公開境界':boundary,'出力.画面内容維持':contents,'出力.全件取得除去':noTree};
  console.log('reader screen observed '+JSON.stringify(result));console.log('reader screen evidence '+JSON.stringify({fullBytes,records}));return result;
}
