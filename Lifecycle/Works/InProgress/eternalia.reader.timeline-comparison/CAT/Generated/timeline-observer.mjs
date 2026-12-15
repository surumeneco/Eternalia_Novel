/** Actual timeline page SFC and Chromium. Only Nuxt transport/context/link
 * adapter are fixtures. The observed DOM is produced by the product page. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {parse,compileScript} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app');
const pagePath=resolve(app,'pages/series/[id]/timeline/index.vue');
const globals=`import {ref,reactive,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useHead=()=>{};
const useRoute=()=>({params:{id:'series'}});
const useFetch=async()=>({data:ref(window.fixture.nodes),pending:ref(false),error:ref(window.fixture.error?{statusCode:503}:null),refresh:async()=>{},clear:()=>{}});
const usePublicReaderRevalidation=()=>({revalidating:ref(false)});
const isPublicUnavailable=e=>e?.statusCode===404;`;
const entry=`import {createApp,h,Suspense} from 'vue';
import Timeline from './pages/series/[id]/timeline/index.vue';
import PageTitle from '~/components/PageTitle.vue';
window.mountTimeline=f=>{window.fixture=f;
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},empty={setup(){return ()=>null;}},link={props:['to'],setup(p,ctx){return ()=>h('a',{href:p.to},ctx.slots.default?.());}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Timeline)});}});
 root.component('PageTitle',PageTitle);root.component('AuthorCreateLink',empty);root.component('ReaderPanel',pass);root.component('TopicPath',empty);root.component('NuxtLink',link);root.component('AuthorEditLink',empty);root.component('ReadingSkeleton',pass);root.mount('#root');
};`;
let cache;
async function bundle(){if(cache)return cache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-timeline-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-timeline',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});cache=result.outputFiles[0].text;return cache;}
const node=(id,kind,parentId,order,title,details={})=>({id,kind,parentId,order,content:{title,body:'',details},publishedAt:1,publicSince:1});
const series=node('series','series',null,0,'World');
const period=(id,order,title,relativeYears)=>node(id,'periodization','series',order,title,{relativeYears,timelineBaseId:'a',timelineBaseTitle:'A',timelineBaseYear:relativeYears});
const a=period('a',1,'A','0'),b=period('b',2,'B','100'),c=period('c',3,'C','-50'),d=period('d',4,'D','300');
const event=(id,parentId,order,year,baseYear)=>node(id,'event',parentId,order,id,{...(year===undefined?{}:{year,timelineBaseYear:baseYear}),timelineBaseId:'a',timelineBaseTitle:'A'});
const events=[event('a1','a',1,'-20','-20'),event('a3','a',3,'96','96'),event('a2','a',2,'96','96'),event('b1','b',1,'-4','96'),event('b2','b',2,'18','118'),event('c1','c',1,'50','0'),event('d1','d',1,'12','312')];
const href=(p,id)=>'/series/series/timeline/periods/'+p+(id?'/events/'+id:'');
const cell=(year,p,...ids)=>[year,ids.map(id=>[id,href(p,id)])];
// Fixed independent expected row/column correspondence. No product conversion in oracle.
const all=[
 ['-20',cell('-20','a','a1'),cell('-120','b'),cell('30','c'),cell('-320','d')],
 ['0',cell('0','a'),cell('-100','b'),cell('50','c','c1'),cell('-300','d')],
 ['96',cell('96','a','a2','a3'),cell('-4','b','b1'),cell('146','c'),cell('-204','d')],
 ['118',cell('118','a'),cell('18','b','b2'),cell('168','c'),cell('-182','d')],
 ['312',cell('312','a'),cell('212','b'),cell('362','c'),cell('12','d','d1')]
];
const conditions=['全区分','二つ','単一区分','全個別未選択','公開区分なし','出来事なし','取得失敗','表示基準変更','全件OFF','全件ON','個別変更後全件ON','個別変更後全件OFF','個別全選択後全件OFF','比較列外の表示基準','表示基準選択取消','未配置のみ'];
function fixture(condition){
 assert.ok(conditions.includes(condition));
 const none=condition==='公開区分なし'||condition==='取得失敗',empty=condition==='出来事なし'||condition==='未配置のみ';
 const selected=condition==='二つ'?['a','c']:['単一区分','個別変更後全件OFF','比較列外の表示基準'].includes(condition)?['b']:condition==='個別変更後全件ON'?['a','c','d']:none?[]:empty?['a','b']:['a','b','c','d'];
 const nodes=condition==='公開区分なし'?[series]:empty?[series,b,a,...(condition==='未配置のみ'?[event('missing','b',1,undefined,undefined)]:[])]:[series,d,b,c,a,...events];
 const columns=selected.map(id=>[id.toUpperCase(),href(id)]);
 const rows=none||empty?[]:all.flatMap(row=>{
  const cells=selected.map(id=>row[['a','b','c','d'].indexOf(id)+1]);
  return cells.some(c=>c[1].length)?[[row[0],...cells]]:[];
 });
 const base=['表示基準変更','表示基準選択取消'].includes(condition)?'B':condition==='比較列外の表示基準'?'C':'A';
 if(base==='B')rows.forEach((row,i)=>{row[0]=['-120','-100','-4','18','212'][i]});
 if(base==='C')rows.forEach((row,i)=>{row[0]=['146','168'][i]});
 return {nodes,selected,columns,rows,base,empty,none,undated:condition==='未配置のみ'?[['missing',href('b','missing')]]:[],error:condition==='取得失敗'};
}
export async function observeTimeline(condition,width=390){
 const f=fixture(condition);const browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setContent('<!doctype html><html><body style="margin:0;padding:8px"><div id="root"></div></body></html>');
  const {descriptor}=parse(await readFile(pagePath,'utf8'));for(const style of descriptor.styles)await page.addStyleTag({content:style.content});
  await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountTimeline(f),f);await page.getByRole('heading',{level:1}).waitFor({timeout:5000}).catch(async e=>{throw Error(JSON.stringify({error:String(e),pageErrors:errors,body:await page.locator('body').innerText()}))});
  const control=page.locator('.period-filter-actions input[type=checkbox]'),individual=id=>page.locator('.period-options input[value="'+id+'"]'),base=page.getByRole('combobox',{name:'readerTimelineDisplayBase'});
  async function selectBase(name){await base.click();await base.fill(name);await page.getByRole('option',{name,exact:true}).click();}
  if(['二つ','単一区分','比較列外の表示基準','個別変更後全件OFF'].includes(condition)){await control.uncheck();for(const id of f.selected)await individual(id).check();}
  if(condition==='全個別未選択')for(const id of ['a','b','c','d'])await individual(id).uncheck();
  if(['全件OFF','全件ON','個別全選択後全件OFF'].includes(condition))await control.uncheck();
  if(condition==='全件ON')await control.check();
  if(condition==='個別変更後全件ON')await individual('b').uncheck();
  if(condition==='個別全選択後全件OFF')for(const id of ['a','b','c','d'])await individual(id).check();
  if(condition==='表示基準変更'||condition==='表示基準選択取消')await selectBase('B');
  if(condition==='比較列外の表示基準')await selectBase('C');
  if(condition==='表示基準選択取消'){await base.click();await base.fill('');await base.fill('not a match');await base.press('Escape');}
  const actual=await page.evaluate(()=>{
   const table=document.querySelector('.timeline-comparison');const links=el=>Array.from(el.querySelectorAll('a')).map(a=>[a.textContent.trim(),a.getAttribute('href')]);
   const columns=table?Array.from(table.querySelectorAll('thead th[scope=col]')).slice(1).flatMap(links):[];
   const rows=table?Array.from(table.querySelectorAll('tbody tr:not(.timeline-empty-row)')).map(tr=>[tr.querySelector('th[scope=row]')?.textContent.trim(),...Array.from(tr.querySelectorAll('td')).map(td=>[td.querySelector('.event-year')?.textContent.trim(),links(td)])]):[];
   const empty=table?Array.from(table.querySelectorAll('tbody .timeline-empty-row')):[];
   const undated=Array.from(document.querySelectorAll('.timeline-unplaced .event-list li a')).map(a=>[a.textContent.trim(),a.getAttribute('href')]);
   const text=document.body.innerText;const count=table?table.querySelectorAll('tbody td a').length:0;
   return {columns,rows,undated,count,emptyCount:empty.length,emptyValid:empty.every(tr=>!tr.textContent.trim()&&!tr.querySelector('a,.event-year')),all:document.querySelector('.period-filter-actions input[type=checkbox]')?.checked??false,individual:document.querySelectorAll('.period-options input:checked').length,base:document.querySelector('.timeline-base-select input')?.value??null,noPeriod:text.includes('readerNoPeriods'),noEvent:text.includes('readerNoTimelineEvents'),error:!!document.querySelector('[role=alert]')&&text.includes('readerLoadFailure'),overflow:document.documentElement.scrollWidth>window.innerWidth,internalLabel:text.includes('readerCommonYear')};
  });
  assert.deepEqual(errors,[]);
  const exact=isDeepStrictEqual(actual.columns,f.columns)&&isDeepStrictEqual(actual.rows,f.rows)&&isDeepStrictEqual(actual.undated,f.undated)&&actual.emptyValid&&!actual.overflow&&!actual.internalLabel;
  const output={'出力.列数':actual.columns.length,'出力.行数':actual.rows.length,'出力.換算済件数':actual.count,'出力.未換算件数':actual.undated.length,'出力.空行数':actual.emptyCount,'出力.全件操作ON':actual.all,'出力.個別ON件数':actual.individual,'出力.表示基準一致':!f.none&&actual.base===f.base,'出力.公開区分なし':actual.noPeriod,'出力.出来事なし':actual.noEvent,'出力.取得失敗':actual.error,'出力.配置一致':exact};
  console.log('CAT comparison observation '+JSON.stringify({condition,actual,output}));return {actual,output};
 }finally{await browser.close();}
}
