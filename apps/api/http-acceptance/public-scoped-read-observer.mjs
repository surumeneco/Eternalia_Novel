import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import 'reflect-metadata';
import pg from 'pg';
import { createNode, editNode, publishNode, setVisibility, moveTip, softDeleteNode,
  publicSeries, publicTree, publicRecent, publicPath, toReader, publicAncestorsOf,
  parseTipRelationIds, parseWordMeanings } from '@eternalia/contracts';

const require=createRequire(import.meta.url);
const {NestFactory}=require('@nestjs/core');
const {AppModule}=require('../dist/app.module.js');
const {PublicClock}=require('../dist/public-clock.service.js');
const {PostgresLibraryService}=require('../dist/postgres-library.service.js');

export async function observePublicScopedRead(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const database=new URL(process.env.DATABASE_URL);
  assert.ok(['postgres:','postgresql:'].includes(database.protocol)&&['127.0.0.1','localhost'].includes(database.hostname),'disposable loopback PostgreSQL required');
  const now=Date.now(), tag='public-scope-'+randomUUID(), draftMarker=tag+'-PRIVATE-DRAFT', secret=tag+'-PRIVATE-SNAPSHOT';
  const repo=new PostgresLibraryService();let library;const ids={};
  try {
    library=await repo.mutate(previous=>{
      let db=previous; const base=now-100;
      const node=id=>db.nodes.find(n=>n.id===id);
      const create=(label,kind,parentId,body='',details={})=>{
        const id=randomUUID();ids[label]=id;db=createNode(db,{id,kind,parentId,content:{title:tag+'-'+label,body,details},now:base});return id;
      };
      const publish=(id,time=base)=>{db=publishNode(db,id,node(id).revision,time);};
      const edit=(id,content)=>{db=editNode(db,id,node(id).revision,content,base);};
      const hide=id=>{db=setVisibility(db,id,node(id).revision,false,null,base);};
      const series=create('series','series',null,'series public'),foreign=create('foreign','series',null,'foreign public');
      const volume=create('volume','volume',series),part=create('part','part',volume),chapter=create('chapter','chapter',part,'published first[[page]]published second');
      const otherVolume=create('other-volume','volume',foreign),otherPart=create('other-part','part',otherVolume);
      for(let i=0;i<16;i++)publish(create('foreign-chapter-'+i,'chapter',otherPart,'foreign published '+i+'x'.repeat(12000)),base+i);
      const category=create('category','category',series),newCategory=create('new-category','category',series),hiddenCategory=create('hidden-category','category',series);
      const related=create('related','tip',category,'related published body'),hiddenTip=create('hidden-tip','tip',hiddenCategory,secret+'x'.repeat(10000));
      const tip=create('tip','tip',category,'source tip',{relatedTipIds:JSON.stringify([related,hiddenTip])});
      const section=create('section','tipSection',tip,'visible section');
      const noun=randomUUID(),language=create('language','language',series,'language public',{wordClasses:JSON.stringify([{id:noun,name:'noun',description:''}])});
      const visibleWord=create('visible-word','word',language,'visible word'),hiddenWord=create('hidden-word','word',language,secret+'word');
      const word=create('word','word',language,'source word',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:noun,definition:'meaning',etymologies:[{id:randomUUID(),languageId:language,wordId:visibleWord,note:'visible'},{id:randomUUID(),languageId:language,wordId:hiddenWord,note:'retained'}]}])});
      const period=create('period','periodization',series,'period',{relativeYears:'-9'}),event=create('event','event',period,'event',{year:'0'});
      const scheduled=create('scheduled','chapter',part,'scheduled public'),deleted=create('deleted','chapter',part,secret+'deleted'),unpublished=create('unpublished','chapter',part,draftMarker+'x'.repeat(20000));
      for(const id of [series,foreign,volume,part,otherVolume,otherPart,chapter,category,newCategory,hiddenCategory,related,hiddenTip,tip,section,language,visibleWord,hiddenWord,word,period,event,scheduled,deleted])publish(id,id===word?base+22:id===tip?base+21:base);
      hide(hiddenCategory);hide(newCategory);hide(hiddenWord);hide(deleted);db=softDeleteNode(db,deleted,node(deleted).revision,base);
      db=setVisibility(db,scheduled,node(scheduled).revision,true,now+1000,base);
      db=moveTip(db,tip,node(tip).revision,newCategory,base);
      edit(chapter,{title:draftMarker,body:draftMarker+'x'.repeat(50000),details:{}});
      edit(visibleWord,{title:tag+'-renamed-visible-word',body:'renamed public',details:{}});publish(visibleWord,base+23);
      return db;
    });
    // Read the actual persisted snapshot (including frozen reference labels), not just the mutation's proposed data.
    library=await repo.read();
  } finally {await repo.onModuleDestroy();}
  const app=await NestFactory.create(AppModule,{logger:false});app.setGlobalPrefix('api');
  const captures=[];let current=null;const original=pg.Client.prototype.query;
  const collect=result=>{if(current&&result?.rows?.length&&result.rows.some(r=>Object.hasOwn(r,'id')&&Object.hasOwn(r,'kind')))current.push(...result.rows);};
  // Call through to the actual PG driver; no SQL/result/capability substitution.
  pg.Client.prototype.query=function(...args){
    if(typeof args.at(-1)==='function'){
      const callback=args.pop();args.push((err,result)=>{if(!err)collect(result);return callback(err,result);});return original.apply(this,args);
    }
    const result=original.apply(this,args);
    return result&&typeof result.then==='function'?result.then(value=>{collect(value);return value;}):result;
  };
  try{
    const baselineRepo=new PostgresLibraryService();let baselineRows;
    try{current=[];await baselineRepo.read();baselineRows=current;current=null;}finally{current=null;await baselineRepo.onModuleDestroy();}
    const baseline={rows:baselineRows.length,bytes:Buffer.byteLength(JSON.stringify(baselineRows))};
    await app.listen(0,'127.0.0.1');const address=app.getHttpServer().address();const origin='http://127.0.0.1:'+address.port;
    const clock=app.get(PublicClock);let instant=now;clock.now=()=>instant;
    const same=(a,b)=>{try{assert.deepEqual(a,b);return true;}catch{return false;}};
    const normalize=value=>JSON.parse(JSON.stringify(value));
    const chain=id=>publicAncestorsOf(library,id).map(n=>n.id);
    const scopes=(items,at)=>{
      const result=new Set(items.flatMap(n=>chain(n.id)));
      for(const item of items){
        const node=library.nodes.find(n=>n.id===item.id);const content=node.published.value;let refs=[];
        if(node.kind==='tip'&&content.details.relatedTipIds!==undefined)refs=parseTipRelationIds(content.details.relatedTipIds);
        if(node.kind==='word'&&content.details.meanings!==undefined)refs=parseWordMeanings(content.details.meanings).flatMap(m=>m.etymologies.flatMap(e=>[e.languageId,e.wordId].filter(Boolean)));
        for(const id of refs)if(toReader(library,id,at))for(const parent of chain(id))result.add(parent);
      }
      return result;
    };
    const request=async(label,path,expected,scope,status=200)=>{
      current=[];const response=await fetch(origin+'/api/public/'+path);const text=await response.text();const rows=current;current=null;let data;try{data=JSON.parse(text);}catch{data=null;}
      const actualIds=[...new Set(rows.map(r=>r.id))].sort();const expectedIds=[...scope].sort();
      const entry={label,status:response.status,expectedStatus:status,response:response.status===status&&(status===404?data?.message==='公開項目が見つかりません。':same(data,normalize(expected))),
        scope:rows.length>0||scope.size===0?same(actualIds,expectedIds):false,rows:rows.length,bytes:Buffer.byteLength(JSON.stringify(rows)),draft:rows.filter(r=>Object.hasOwn(r,'draft_content')||Object.hasOwn(r,'draft_revision')||Object.hasOwn(r,'draft')).length,
        secret:text.includes(draftMarker)||text.includes(secret)};captures.push(entry);return {entry,data};
    };
    const item=async(label,id,at=now)=>{instant=at;const expected=toReader(library,id,at);return request(label,'items/'+id,expected,expected?scopes([expected],at):new Set(),expected?200:404);};
    const path=async(label,id,at=now)=>{instant=at;const expected=publicPath(library,id,at);return request(label,'items/'+id+'/path',expected,expected.length?scopes(expected,at):new Set(),expected.length?200:404);};
    const chapter=await item('item-chapter',ids.chapter);const tip=await item('item-tip',ids.tip);const word=await item('item-word',ids.word);
    const oldPath=await path('path-tip',ids.tip);await path('path-chapter',ids.chapter);await path('path-word',ids.word);
    instant=now;const roots=publicSeries(library,now);await request('series','series',roots,scopes(roots,now));
    const recent=publicRecent(library,now,12);await request('recent','recent',recent,scopes(recent,now));
    const tree=publicTree(library,ids.series,now);await request('tree','series/'+ids.series+'/tree',tree,scopes(tree,now));
    for(const label of ['hidden-tip','hidden-word','deleted','unpublished','scheduled'])await item('deny-'+label,ids[label]);
    await item('deny-missing',randomUUID());await path('path-hidden',ids['hidden-tip']);
    await request('tree-hidden','series/'+ids['hidden-category']+'/tree',[],new Set(),404);
    const atBoundary=await item('schedule-equality',ids.scheduled,now+1000);
    const origins=word.data?.content?.details?.meanings?JSON.parse(word.data.content.details.meanings)[0].etymologies:[];
    const refsCorrect=tip.data?.parentId===ids.category&&same(JSON.parse(tip.data?.content?.details?.relatedTips??'[]'),[{id:ids.related,title:tag+'-related'}])&&
      oldPath.data?.at(-2)?.id===ids.category&&origins[0]?.wordTitle===tag+'-renamed-visible-word'&&origins[1]?.wordId===ids['hidden-word']&&origins[1]?.wordTitle===tag+'-hidden-word';
    const output={'出力.公開応答一致':captures.every(c=>c.response),'出力.実効公開境界':captures.every(c=>!c.secret)&&chapter.data?.content?.pages?.join('|')==='published first|published second'&&atBoundary.entry.status===200&&captures.filter(c=>c.label.startsWith('deny-')||c.label==='path-hidden'||c.label==='tree-hidden').every(c=>c.status===404),
      '出力.公開参照一致':refsCorrect,'出力.個別取得範囲':captures.filter(c=>c.label.startsWith('item-')||c.label.startsWith('deny-')||c.label==='schedule-equality').every(c=>c.scope),
      '出力.祖先取得範囲':captures.filter(c=>c.label.startsWith('path-')).every(c=>c.scope),'出力.シリーズ取得範囲':captures.find(c=>c.label==='series').scope,'出力.新着取得範囲':captures.find(c=>c.label==='recent').scope,'出力.ツリー取得範囲':captures.filter(c=>c.label.startsWith('tree')).every(c=>c.scope),'出力.下書き列取得数':captures.reduce((n,c)=>n+c.draft,0)};
    console.log('public scoped observed',JSON.stringify(output));console.log('public scoped evidence',JSON.stringify({total:library.nodes.length,baseline,reads:captures}));return output;
  }finally{current=null;pg.Client.prototype.query=original;await app.close();}
}
