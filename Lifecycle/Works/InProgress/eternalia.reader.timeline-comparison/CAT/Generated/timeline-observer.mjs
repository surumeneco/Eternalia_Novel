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
const useFetch=async url=>{assertURL(url());return {data:ref(window.fixture.nodes),pending:ref(false),error:ref(window.fixture.error?{statusCode:503}:null),refresh:async()=>{},clear:()=>{}};};
const assertURL=path=>{if(path!=='/api/public/series/series/screen/timeline/series')throw Error('Unexpected URL '+path);};
const usePublicReaderRevalidation=()=>({revalidating:ref(false)});
const isPublicUnavailable=e=>e?.statusCode===404;`;
const entry=`import {createApp,h,Suspense} from 'vue';
import Timeline from './pages/series/[id]/timeline/index.vue';
import PageTitle from '~/components/PageTitle.vue';
window.mountTimeline=f=>{window.fixture=f;
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},empty={setup(){return ()=>null;}},link={props:['to'],setup(p,ctx){return ()=>h('a',{href:p.to},ctx.slots.default?.());}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Timeline)});}});
 root.component('ReaderPanel',pass);root.component('TopicPath',empty);root.component('PageTitle',PageTitle);root.component('NuxtLink',link);root.component('AuthorEditLink',empty);root.component('AuthorCreateLink',empty);root.component('ReadingSkeleton',pass);root.mount('#root');
};`;
let cache;
async function bundle(){if(cache)return cache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-timeline-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-timeline',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);const script=compileScript(descriptor,{id:a.path,inlineTemplate:true});return {contents:globals+'\n'+script.content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});cache=result.outputFiles[0].text;return cache;}
const node=(id,kind,parentId,order,title,details={})=>({id,kind,parentId,order,content:{title,body:'',details},publishedAt:1,publicSince:1});
const series=node('series','series',null,0,'World');
const a=node('a','periodization','series',1,'A',{relativeYears:'0'}),b=node('b','periodization','series',2,'B',{relativeYears:'100'}),c=node('c','periodization','series',3,'C',{relativeYears:'-50'}),d=node('d','periodization','series',4,'D');
const event=(id,parentId,order,year)=>node(id,'event',parentId,order,id,{year});
const events=[event('a1','a',1,'-20'),event('a3','a',3,'96'),event('a2','a',2,'96'),event('b1','b',1,'-4'),event('b2','b',2,'18'),event('c1','c',1,'50'),event('d1','d',1,'12')];
const href=(period,id)=>'/series/series/timeline/periods/'+period+(id?'/events/'+id:'');
const cell=(year,period,...ids)=>[year,ids.map(id=>[id,href(period,id)])];
// Independent expected records for the fixed fixture; not computed by product grouping or conversion.
const all=[[-20,cell('-20','a','a1'),cell('-120','b'),cell('30','c'),cell('—','d')],[0,cell('0','a'),cell('-100','b'),cell('50','c','c1'),cell('—','d')],[96,cell('96','a','a2','a3'),cell('-4','b','b1'),cell('146','c'),cell('—','d')],[118,cell('118','a'),cell('18','b','b2'),cell('168','c'),cell('—','d')]];
function fixture(condition){
 const selected=condition==='二つ'?['a','c']:condition==='単一区分'?['b']:condition==='選択なし'?[]:condition==='出来事なし'?['a','b']:condition==='公開区分なし'||condition==='取得失敗'?[]:['a','b','c','d'];
 const nodes=condition==='公開区分なし'?[series]:condition==='出来事なし'?[series,b,a]:[series,d,b,c,a,...events];
 const columns=selected.map(id=>[id.toUpperCase(),href(id)]);
 const rows=condition==='全区分'?all:condition==='二つ'?[[...all[0].slice(0,2),all[0][3]],[...all[1].slice(0,2),all[1][3]],[...all[2].slice(0,2),all[2][3]]]:condition==='単一区分'?[[96,all[2][2]],[118,all[3][2]]]:[];
 return {nodes,selected,columns,rows,undated:condition==='全区分'?[['d1',href('d','d1')]]:[],error:condition==='取得失敗'};
}
export async function observeTimeline(condition,width=390){const f=fixture(condition);const browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.setContent('<!doctype html><html><body style="margin:0;padding:8px"><div id="root"></div></body></html>');
 const {descriptor}=parse(await readFile(pagePath,'utf8'));for(const style of descriptor.styles)await page.addStyleTag({content:style.content});
 await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountTimeline(f),f);await page.getByRole('heading',{level:1}).waitFor();
 const choices=page.locator('.period-filter input[type=checkbox]');
 if(await choices.count()&&['二つ','単一区分','選択なし'].includes(condition)){
  await page.getByRole('button',{name:'readerClearPeriods',exact:true}).click();
  for(const id of f.selected)await page.locator(`.period-filter input[value="${id}"]`).check();
 }
 const actual=await page.evaluate(()=>{
  const table=document.querySelector('.timeline-comparison');const links=el=>Array.from(el.querySelectorAll('a')).map(a=>[a.textContent.trim(),a.getAttribute('href')]);
  const columns=table?Array.from(table.querySelectorAll('thead th[scope=col]')).slice(1).flatMap(links):[];
  const rows=table?Array.from(table.querySelectorAll('tbody tr')).map(tr=>[Number(tr.querySelector('th[scope=row]')?.textContent.trim()),...Array.from(tr.querySelectorAll('td')).map(td=>[td.querySelector('.event-year')?.textContent.trim(),links(td)])]):[];
  const undated=Array.from(document.querySelectorAll('.timeline-unplaced .event-list li a')).map(a=>[a.textContent.trim(),a.getAttribute('href')]);
  const text=document.body.innerText;const count=table?Array.from(table.querySelectorAll('tbody td a')).length:0;
  return {columns,rows,undated,count,selection:text.includes('readerChoosePeriods'),noPeriod:text.includes('readerNoPeriods'),noEvent:text.includes('readerNoTimelineEvents'),error:!!document.querySelector('[role=alert]')&&text.includes('readerLoadFailure'),overflow:document.documentElement.scrollWidth>window.innerWidth};
 });
 assert.deepEqual(errors,[]);
 console.log('Actual observed DOM',JSON.stringify({condition,actual}));
 const exact=isDeepStrictEqual(actual.columns,f.columns)&&isDeepStrictEqual(actual.rows,f.rows)&&isDeepStrictEqual(actual.undated,f.undated);
 return {actual,output:{'出力.列数':actual.columns.length,'出力.行数':actual.rows.length,'出力.換算済件数':actual.count,'出力.未換算件数':actual.undated.length,'出力.選択要求':actual.selection,'出力.公開区分なし':actual.noPeriod,'出力.出来事なし':actual.noEvent,'出力.取得失敗':actual.error,'出力.配置一致':exact&&!actual.overflow}};
 }finally{await browser.close();}}
