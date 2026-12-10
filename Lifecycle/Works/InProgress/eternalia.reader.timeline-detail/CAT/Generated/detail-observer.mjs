/** Observe the actual ReaderDomainDetail SFC in Chromium; Nuxt context, public
 * API fixture, and unrelated child components are adapters, not actual HTTP. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {parse,compileScript} from '@vue/compiler-sfc';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const repo=fileURLToPath(new URL('../../../../../../',import.meta.url)),app=resolve(repo,'apps/web/app'),pagePath=resolve(app,'components/ReaderDomainDetail.vue');
const globals=`import {ref,reactive,computed,watch,onMounted,onBeforeUnmount,nextTick} from 'vue';
const useUiLocale=()=>({t:key=>key,language:ref('ja')});
const useHead=()=>{};
const useRoute=()=>({path:window.fixture.path});
const useFetch=async url=>{const path=url();if(path!=='/api/public/series/series/screen/detail/'+window.fixture.item.id)throw Error('Unexpected URL '+path);return {data:ref(window.fixture.nodes),pending:ref(false),error:ref(null),refresh:async()=>{},clear:()=>{}};};
const usePublicReaderRevalidation=()=>({revalidating:ref(false)});
const isPublicUnavailable=e=>e?.statusCode===404;`;
const entry=`import {createApp,h,Suspense} from 'vue';
import Detail from './components/ReaderDomainDetail.vue';
import PageTitle from '~/components/PageTitle.vue';
window.mountDetail=f=>{window.fixture=f;
 const pass={setup(_,ctx){return ()=>h('div',ctx.slots.default?.());}},empty={setup(){return ()=>null;}},link={props:['to'],setup(p,ctx){return ()=>h('a',{href:p.to},ctx.slots.default?.());}};
 const root=createApp({setup(){return ()=>h(Suspense,null,{default:()=>h(Detail,{seriesId:'series',nodeId:f.item.id,kind:f.item.kind})});}});
 for(const name of ['ReaderPanel','ReadingSkeleton'])root.component(name,pass);
 for(const name of ['TopicPath','AuthorEditLink','RichContent','TipLinksReader','WordMeaningsReader','LanguageStructureReader'])root.component(name,empty);
 root.component('PageTitle',PageTitle);root.component('NuxtLink',link);root.mount('#root');};`;
let cache;
async function bundle(){if(cache)return cache;const result=await build({stdin:{contents:entry,resolveDir:app,sourcefile:'cat-detail-entry.ts',loader:'ts'},absWorkingDir:app,bundle:true,format:'iife',platform:'browser',write:false,logLevel:'silent',define:{'process.env.NODE_ENV':'"development"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},plugins:[{name:'actual-detail',setup(b){
 b.onResolve({filter:/^~\//},a=>b.resolve(resolve(app,a.path.slice(2)),{kind:a.kind,resolveDir:a.resolveDir}));
 b.onResolve({filter:/^@eternalia\/contracts$/},()=>({path:resolve(repo,'packages/contracts/src/index.ts')}));
 b.onLoad({filter:/\.vue$/},async a=>{const {descriptor,errors}=parse(await readFile(a.path,'utf8'),{filename:a.path});assert.deepEqual(errors,[]);return {contents:globals+'\n'+compileScript(descriptor,{id:a.path,inlineTemplate:true}).content,loader:'ts',resolveDir:resolve(a.path,'..')};});
 }}]});cache=result.outputFiles[0].text;return cache;}
const node=(id,kind,parentId,order,title,details={})=>({id,kind,parentId,order,content:{title,body:'',details},publishedAt:1,publicSince:1});
const s=node('series','series',null,0,'World'), a=node('a','periodization','series',1,'A',{relativeYears:'100'}), b=node('b','periodization','series',2,'B'), c=node('c','periodization','series',3,'C',{relativeYears:'0'});
const e=(id,parentId,order,year)=>node(id,'event',parentId,order,id,year===undefined?{}:{year});
const negative=e('negative','a',2,'-5'), later=e('later','a',1,'12'), zero=e('zero','c',1,'0'), unknown=e('unknown','b',1,'0'), unset=e('unset','a',3), other=e('other','b',2,'5');
const area='/series/series/timeline', href=(p,id)=>area+'/periods/'+p+(id?'/events/'+id:'');
const missing='readerRefYearUnavailable';
function fixture(condition){
 const item=({'区分既知':a,'区分未知':b,'出来事負年':negative,'出来事零年':zero,'出来事換算不能':unknown,'誤経路':negative})[condition];
 const wrong=condition==='誤経路', path=wrong?href('b',item.id):item.kind==='event'?href(item.parentId,item.id):href(item.id);
 const years=wrong?[]:item===a?['100']:item===b?[missing]:item===negative?['-5','95']:item===zero?['0','0']:['0',missing];
 const rows=item===a?[['negative','-5','95',href('a','negative')],['later','12','112',href('a','later')],['unset',missing,missing,href('a','unset')]]:item===b?[['unknown','0',missing,href('b','unknown')],['other','5',missing,href('b','other')]]:[];
 const periodLink=wrong||item.kind!=='event'?null:href(item.parentId);
 return {item,path,nodes:[s,b,c,a,later,other,negative,zero,unknown,unset],years,rows,periodLink,back:wrong?null:area,wrong};
}
export async function observeDetail(condition){const f=fixture(condition);const browser=await chromium.launch({headless:true,...(process.env.CAT_COMPONENT_CHROMIUM?{executablePath:process.env.CAT_COMPONENT_CHROMIUM}:{}),args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844}}), errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.setContent('<div id="root"></div>');await page.addScriptTag({content:await bundle()});await page.evaluate(f=>window.mountDetail(f),f);await page.getByRole('heading',{level:1}).waitFor();
 const actual=await page.evaluate(()=>({years:Array.from(document.querySelectorAll('.timeline-detail-years dd')).map(el=>el.textContent.trim()),rows:Array.from(document.querySelectorAll('.timeline-detail-events li')).map(li=>{const link=li.querySelector('a');return [link?.textContent.trim(),...Array.from(li.querySelectorAll('.event-year-value')).map(x=>x.textContent.trim()),link?.getAttribute('href')];}),periodLink:document.querySelector('.timeline-detail-period a')?.getAttribute('href')??null,back:document.querySelector('.timeline-detail-back')?.getAttribute('href')??null,internal:Array.from(document.querySelectorAll('dt')).some(x=>['year','relativeYears'].includes(x.textContent.trim())),unavailable:!!document.querySelector('[role=alert]')&&!document.querySelector('article')}));assert.deepEqual(errors,[]);
 console.log('Actual observed DOM',JSON.stringify({condition,actual}));
 return {actual,output:{'出力.年表示一致':isDeepStrictEqual(actual.years,f.years),'出力.リンク一覧一致':isDeepStrictEqual(actual.rows,f.rows)&&actual.periodLink===f.periodLink&&actual.back===f.back,'出力.内部キーなし':!actual.internal,'出力.不可視':actual.unavailable}};
 }finally{await browser.close();}}
